import fs from 'node:fs/promises'
import path from 'node:path'
import { db } from './db.js'
import { UPLOAD_DIR } from './config.js'
import { ApiError } from './lib.js'

// Development-only adapter. It exposes the small part of the Supabase client
// the routes use, backed by the local SQLite database and uploads folder.
// Production still talks to the real Supabase project.

const TABLES = new Set(['products', 'orders', 'order_items'])
const BOOLEAN_COLUMNS = new Set(['active', 'sold_out'])

function tableName(table) {
  if (!TABLES.has(table)) throw new Error(`Unknown table: ${table}`)
  return table
}

function columnName(column) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(column)) {
    throw new Error(`Invalid column: ${column}`)
  }
  return column
}

function toSqlValue(value) {
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value === undefined) return null
  return value
}

function decodeFilterValue(column, value) {
  if (BOOLEAN_COLUMNS.has(column)) {
    if (value === 'true') return 1
    if (value === 'false') return 0
  }
  return value
}

function parseQuery(query = '') {
  const params = new URLSearchParams(query)
  const filters = []
  let orderBy = ''
  let limit = null

  for (const [key, value] of params) {
    if (key === 'select') continue

    if (key === 'order') {
      const parts = value.split(',').map((part) => {
        const [column, direction = 'asc'] = part.split('.')
        return `${columnName(column)} ${direction.toLowerCase() === 'desc' ? 'DESC' : 'ASC'}`
      })
      orderBy = parts.length ? ` ORDER BY ${parts.join(', ')}` : ''
      continue
    }

    if (key === 'limit') {
      const parsed = Number(value)
      limit = Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : null
      continue
    }

    const column = columnName(key)
    const dot = value.indexOf('.')
    const operator = value.slice(0, dot)
    const operand = value.slice(dot + 1)

    if (operator === 'eq') {
      filters.push({ sql: `${column} = ?`, params: [decodeFilterValue(column, operand)] })
    } else if (operator === 'in') {
      const inner = operand.replace(/^\(/, '').replace(/\)$/, '')
      const values = inner ? inner.split(',').map((item) => decodeFilterValue(column, item)) : []
      filters.push(
        values.length
          ? { sql: `${column} IN (${values.map(() => '?').join(', ')})`, params: values }
          : { sql: '0 = 1', params: [] },
      )
    } else {
      throw new Error(`Unsupported filter: ${key}=${value}`)
    }
  }

  return {
    where: filters.length ? ` WHERE ${filters.map((filter) => filter.sql).join(' AND ')}` : '',
    params: filters.flatMap((filter) => filter.params),
    orderBy,
    tail: limit === null ? '' : ` LIMIT ${limit}`,
  }
}

function insertRow(table, row) {
  const entries = Object.entries(row || {}).filter(([, value]) => value !== undefined)
  if (!entries.length) throw new Error('Cannot insert an empty row.')
  const columns = entries.map(([column]) => columnName(column))
  const placeholders = columns.map(() => '?').join(', ')
  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`
  const result = db.prepare(sql).all(...entries.map(([, value]) => toSqlValue(value)))
  return result[0]
}

function placeOrder(args) {
  const items = (Array.isArray(args.p_items) ? args.p_items : [])
    .map((item) => ({ productId: Number(item.productId), quantity: Number(item.quantity) }))
    .sort((a, b) => a.productId - b.productId)

  db.exec('BEGIN IMMEDIATE')
  try {
    let subtotal = 0
    const lines = []

    for (const item of items) {
      const product = db
        .prepare('SELECT * FROM products WHERE id = ? AND active = 1')
        .get(item.productId)

      if (!product) {
        throw new ApiError(409, 'One of the pieces in your bag is no longer available.')
      }
      if (product.sold_out || product.stock < item.quantity) {
        throw new ApiError(
          409,
          `${product.name} is sold out or has fewer pieces available.`,
        )
      }

      const lineTotal = product.price_cents * item.quantity
      subtotal += lineTotal
      lines.push({
        product_id: product.id,
        name: product.name,
        unit_price_cents: product.price_cents,
        quantity: item.quantity,
        line_total_cents: lineTotal,
      })
    }

    const delivery = Number(args.p_delivery_cents || 0)
    const total = subtotal + delivery

    const order = db
      .prepare(
        `INSERT INTO orders
          (order_number, customer_name, phone, city, address, note, payment_method,
           subtotal_cents, delivery_cents, total_cents)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
      )
      .get(
        args.p_order_number,
        args.p_customer_name,
        args.p_phone,
        args.p_city,
        args.p_address,
        args.p_note ?? '',
        args.p_payment_method,
        subtotal,
        delivery,
        total,
      )

    const insertItem = db.prepare(
      `INSERT INTO order_items
        (order_id, product_id, name, unit_price_cents, quantity, line_total_cents)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    const updateStock = db.prepare(
      `UPDATE products
          SET stock = stock - ?,
              sold_out = CASE WHEN stock - ? <= 0 THEN 1 ELSE 0 END,
              updated_at = datetime('now')
        WHERE id = ?`,
    )

    for (const line of lines) {
      insertItem.run(
        order.id,
        line.product_id,
        line.name,
        line.unit_price_cents,
        line.quantity,
        line.line_total_cents,
      )
      updateStock.run(line.quantity, line.quantity, line.product_id)
    }

    db.exec('COMMIT')
    return {
      id: order.id,
      subtotal_cents: subtotal,
      delivery_cents: delivery,
      total_cents: total,
      items: lines,
    }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function updateOrderStatus(args) {
  const id = Number(args.p_order_id)
  const status = args.p_status

  db.exec('BEGIN IMMEDIATE')
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
    if (!order) {
      db.exec('COMMIT')
      return false
    }

    if (order.status !== status) {
      const items = db
        .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY product_id')
        .all(id)

      if (order.status !== 'cancelled' && status === 'cancelled') {
        const restore = db.prepare(
          `UPDATE products
              SET stock = stock + ?, sold_out = 0, updated_at = datetime('now')
            WHERE id = ?`,
        )
        for (const item of items) {
          if (item.product_id != null) restore.run(item.quantity, item.product_id)
        }
      } else if (order.status === 'cancelled' && status !== 'cancelled') {
        const consume = db.prepare(
          `UPDATE products
              SET stock = stock - ?,
                  sold_out = CASE WHEN stock - ? <= 0 THEN 1 ELSE 0 END,
                  updated_at = datetime('now')
            WHERE id = ? AND active = 1 AND stock >= ?`,
        )
        for (const item of items) {
          if (item.product_id == null) continue
          const result = consume.run(
            item.quantity,
            item.quantity,
            item.product_id,
            item.quantity,
          )
          if (!result.changes) {
            throw new ApiError(
              409,
              `Cannot reopen this order: ${item.name} is out of stock.`,
            )
          }
        }
      }

      db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        status,
        id,
      )
    }

    db.exec('COMMIT')
    return true
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function stats() {
  const value = (sql) => db.prepare(sql).get().n
  return {
    products: value('SELECT COUNT(*) AS n FROM products WHERE active = 1'),
    low_stock: value(
      'SELECT COUNT(*) AS n FROM products WHERE active = 1 AND stock <= 2 AND sold_out = 0',
    ),
    orders: value('SELECT COUNT(*) AS n FROM orders'),
    new_orders: value("SELECT COUNT(*) AS n FROM orders WHERE status = 'new'"),
    revenue_cents: value(
      "SELECT COALESCE(SUM(total_cents), 0) AS n FROM orders WHERE status <> 'cancelled'",
    ),
  }
}

export function createLocalSupabase(baseUrl) {
  const origin = baseUrl.replace(/\/$/, '')

  return {
    select(table, query) {
      tableName(table)
      const { where, params, orderBy, tail } = parseQuery(query)
      return db
        .prepare(`SELECT * FROM ${table}${where}${orderBy}${tail}`)
        .all(...params)
    },

    insert(table, rows) {
      tableName(table)
      return (Array.isArray(rows) ? rows : [rows]).map((row) => insertRow(table, row))
    },

    upsert(table, rows) {
      tableName(table)
      return (Array.isArray(rows) ? rows : [rows]).map((row) => {
        const entries = Object.entries(row || {}).filter(([, value]) => value !== undefined)
        const columns = entries.map(([column]) => columnName(column))
        const updates = columns
          .filter((column) => column !== 'id')
          .map((column) => `${column} = excluded.${column}`)
          .join(', ')
        const placeholders = columns.map(() => '?').join(', ')
        const conflict = updates
          ? `ON CONFLICT(id) DO UPDATE SET ${updates}`
          : 'ON CONFLICT(id) DO NOTHING'
        const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) ${conflict} RETURNING *`
        return db.prepare(sql).all(...entries.map(([, value]) => toSqlValue(value)))[0]
      })
    },

    update(table, query, values) {
      tableName(table)
      const entries = Object.entries(values || {}).filter(([, value]) => value !== undefined)
      if (!entries.length) return this.select(table, query)
      const set = entries.map(([column]) => `${columnName(column)} = ?`).join(', ')
      const { where, params } = parseQuery(query)
      const sql = `UPDATE ${table} SET ${set}${where} RETURNING *`
      return db
        .prepare(sql)
        .all(...entries.map(([, value]) => toSqlValue(value)), ...params)
    },

    async rpc(name, args = {}) {
      if (name === 'place_shop_order') return placeOrder(args)
      if (name === 'update_shop_order_status') return updateOrderStatus(args)
      if (name === 'shop_admin_stats') return stats()
      if (name === 'sync_shop_identity_sequences') return null
      throw new Error(`Unknown local RPC: ${name}`)
    },

    async uploadImage(name, buffer) {
      if (!/^[a-f0-9-]+\.webp$/i.test(name)) throw new ApiError(400, 'Invalid image name.')
      await fs.writeFile(path.join(UPLOAD_DIR, name), buffer, { mode: 0o640 })
      return `${origin}/uploads/${name}`
    },

    async deleteImage(name) {
      if (!/^[a-f0-9-]+\.webp$/i.test(name)) return
      await fs.unlink(path.join(UPLOAD_DIR, name)).catch(() => {})
    },

    async health() {
      db.prepare('SELECT 1 AS ok').get()
      return true
    },
  }
}
