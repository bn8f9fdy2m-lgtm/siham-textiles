import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DB_PATH, UPLOAD_DIR } from './config.js'
import { supabase } from './supabase.js'

if (!fs.existsSync(DB_PATH)) {
  console.error(`[migration] SQLite database not found: ${DB_PATH}`)
  process.exit(1)
}

const db = new DatabaseSync(DB_PATH, { readOnly: true })
const read = (sql) => db.prepare(sql).all()
const batches = async (table, rows) => {
  for (let i = 0; i < rows.length; i += 100) await supabase.upsert(table, rows.slice(i, i + 100))
}

try {
  const products = read('SELECT * FROM products ORDER BY id')
  const orders = read('SELECT * FROM orders ORDER BY id')
  const items = read('SELECT * FROM order_items ORDER BY id')

  for (const product of products) {
    if (!product.image_url?.startsWith('/uploads/')) continue
    const filename = path.basename(product.image_url)
    const file = path.join(UPLOAD_DIR, filename)
    if (!filename || !file.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(file)) {
      console.warn(`[migration] Image missing for product ${product.id}; importing it without a photo.`)
      product.image_url = null
      continue
    }
    product.image_url = await supabase.uploadImage(filename, fs.readFileSync(file), true)
    console.log(`[migration] Uploaded image for product ${product.id}`)
  }
  for (const product of products) {
    product.sold_out = Boolean(product.sold_out)
    product.active = Boolean(product.active)
  }

  await batches('products', products)
  await batches('orders', orders)
  await batches('order_items', items)
  await supabase.rpc('sync_shop_identity_sequences', {})
  console.log(`[migration] Imported ${products.length} products, ${orders.length} orders, and ${items.length} order lines.`)
  console.log('[migration] SQLite data is unchanged. Keep its backup until the Supabase data is reviewed.')
} finally {
  db.close()
}
