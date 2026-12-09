import crypto from 'node:crypto'

export class ApiError extends Error {
  constructor(status, message, details = undefined) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export function productJson(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    compareAtCents: row.compare_at_cents,
    imageUrl: row.image_url,
    category: row.category,
    stock: row.stock,
    soldOut: Boolean(row.sold_out) || row.stock <= 0,
    active: Boolean(row.active),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function orderJson(order, items) {
  return {
    id: order.id,
    orderNumber: order.order_number,
    customerName: order.customer_name,
    phone: order.phone,
    city: order.city,
    address: order.address,
    note: order.note,
    paymentMethod: order.payment_method,
    status: order.status,
    subtotalCents: order.subtotal_cents,
    deliveryCents: order.delivery_cents,
    totalCents: order.total_cents,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items: items.map((item) => ({
      id: item.id,
      productId: item.product_id,
      name: item.name,
      unitPriceCents: item.unit_price_cents,
      quantity: item.quantity,
      lineTotalCents: item.line_total_cents,
    })),
  }
}

export function makeOrderNumber() {
  const now = new Date()
  const year = String(now.getFullYear()).slice(-2)
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const token = crypto.randomBytes(4).toString('hex').toUpperCase()
  return `SD-${year}${month}-${token}`
}

export function normalizePhone(input) {
  let digits = String(input || '').replace(/[^\d+]/g, '')
  if (digits.startsWith('+251')) digits = digits.slice(4)
  else if (digits.startsWith('251')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)

  if (!/^[79]\d{8}$/.test(digits)) return null
  return `+251${digits}`
}

export function money(cents) {
  return `Br ${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}
