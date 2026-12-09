import crypto from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import sharp from 'sharp'
import { ADMIN_TOTP_SECRET, TOTP_REQUIRED, SUPABASE_URL } from '../config.js'
import { supabase, supabaseImageName } from '../supabase.js'
import { clearAdminCookie, requireAdmin, setAdminCookie, signAdminToken, verifyAdminPassword, adminOriginGuard } from '../auth.js'
import { uploadLimiter } from '../limiters.js'
import { verifyTotp } from '../totp.js'
import { ApiError, asyncHandler, orderJson, productJson } from '../lib.js'
import { z } from 'zod'

export const adminRouter = Router()
adminRouter.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
adminRouter.use(adminOriginGuard)

const loginSchema = z.object({ password: z.string().min(1, 'Enter your password.').max(200), code: z.string().regex(/^\d{6}$/).optional() })
let lastTotpStep = 0

adminRouter.get('/login-config', (req, res) => res.json({ totpRequired: TOTP_REQUIRED }))
adminRouter.post('/login', asyncHandler(async (req, res) => {
  const { password, code } = loginSchema.parse(req.body)
  if (!(await verifyAdminPassword(password))) throw new ApiError(401, 'Incorrect sign-in details.')
  if (TOTP_REQUIRED) {
    const step = verifyTotp(ADMIN_TOTP_SECRET, code)
    if (!step || step <= lastTotpStep) throw new ApiError(401, 'Incorrect sign-in details.')
    lastTotpStep = step
  }
  setAdminCookie(res, signAdminToken())
  console.log(`[admin] sign-in from ${req.ip}`)
  res.json({ ok: true })
}))
adminRouter.post('/logout', (req, res) => { clearAdminCookie(res); res.json({ ok: true }) })
adminRouter.get('/me', requireAdmin, (req, res) => res.json({ ok: true, role: 'admin' }))
adminRouter.get('/stats', requireAdmin, asyncHandler(async (req, res) => {
  const s = await supabase.rpc('shop_admin_stats', {})
  res.json({ stats: { products: s.products, lowStock: s.low_stock, orders: s.orders, newOrders: s.new_orders, revenueCents: Number(s.revenue_cents) } })
}))

const imageUrlSchema = z.string().url().refine(value => {
  try { return new URL(value).origin === SUPABASE_URL } catch { return false }
}, 'Image must be stored in this shop\'s Supabase project.').nullable()
const productFields = {
  name: z.string().trim().min(1, 'Product name is required.').max(120),
  description: z.string().trim().max(2000).optional().default(''),
  priceCents: z.number().int().min(1, 'Price must be greater than zero.').max(1_000_000_000),
  compareAtCents: z.number().int().min(1).max(1_000_000_000).nullable().optional().default(null),
  imageUrl: imageUrlSchema.optional().default(null),
  category: z.string().trim().min(1).max(60).optional().default('New Arrival'),
  stock: z.number().int().min(0).max(9999).optional().default(0),
  soldOut: z.boolean().optional().default(false), active: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
}
const createSchema = z.object(productFields)
const updateSchema = z.object({ ...productFields,
  name: productFields.name.optional(), description: productFields.description.optional(),
  priceCents: productFields.priceCents.optional(), compareAtCents: productFields.compareAtCents.optional(),
  imageUrl: imageUrlSchema.optional(), category: productFields.category.optional(), stock: productFields.stock.optional(),
  soldOut: productFields.soldOut.optional(), active: productFields.active.optional(), sortOrder: productFields.sortOrder.optional(),
}).strict()
function rowToInput(row) {
  return { name: row.name, description: row.description, priceCents: row.price_cents,
    compareAtCents: row.compare_at_cents, imageUrl: row.image_url, category: row.category,
    stock: row.stock, soldOut: Boolean(row.sold_out), active: Boolean(row.active), sortOrder: row.sort_order }
}
function databaseFields(data) {
  return { name: data.name, description: data.description, price_cents: data.priceCents,
    compare_at_cents: data.compareAtCents, image_url: data.imageUrl, category: data.category,
    stock: data.stock, sold_out: data.soldOut, active: data.active, sort_order: data.sortOrder, updated_at: new Date().toISOString() }
}
function validateCompareAt(data) {
  if (data.compareAtCents != null && data.compareAtCents <= data.priceCents) throw new ApiError(400, 'The compare at price must be higher than the selling price.')
}
async function removeImage(imageUrl) {
  const name = supabaseImageName(imageUrl)
  if (name) await supabase.deleteImage(name).catch(error => console.warn('[storage] Could not remove old image:', error.message))
}

adminRouter.get('/products', requireAdmin, asyncHandler(async (req, res) => {
  const rows = await supabase.select('products', 'select=*&order=active.desc,sort_order.asc,id.asc')
  res.json({ products: rows.map(productJson) })
}))
adminRouter.post('/products', requireAdmin, asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body)
  validateCompareAt(data)
  const [row] = await supabase.insert('products', databaseFields(data))
  res.status(201).json({ product: productJson(row) })
}))
adminRouter.patch('/products/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new ApiError(404, 'Product not found.')
  const existingRows = await supabase.select('products', `select=*&id=eq.${id}&limit=1`)
  const existing = existingRows[0]
  if (!existing) throw new ApiError(404, 'Product not found.')
  const patch = updateSchema.parse(req.body)
  const merged = createSchema.parse({ ...rowToInput(existing), ...patch })
  validateCompareAt(merged)
  const [row] = await supabase.update('products', `id=eq.${id}`, databaseFields(merged))
  if (existing.image_url && existing.image_url !== merged.imageUrl) await removeImage(existing.image_url)
  res.json({ product: productJson(row) })
}))
adminRouter.delete('/products/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new ApiError(404, 'Product not found.')
  const rows = await supabase.update('products', `id=eq.${id}`, { active: false, updated_at: new Date().toISOString() })
  if (!rows.length) throw new ApiError(404, 'Product not found.')
  res.json({ ok: true })
}))

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!new Set(['image/jpeg', 'image/png', 'image/webp']).has(file.mimetype)) return callback(new ApiError(400, 'Please upload a JPG, PNG or WebP image.'))
    callback(null, true)
  },
})
adminRouter.post('/upload', uploadLimiter, requireAdmin, upload.single('image'), asyncHandler(async (req, res) => {
  if (!req.file?.buffer?.length) throw new ApiError(400, 'Please choose an image to upload.')
  try {
    const image = sharp(req.file.buffer, { failOn: 'error' }).rotate()
    const metadata = await image.metadata()
    if (!metadata.width || !metadata.height || metadata.width < 300 || metadata.height < 300) throw new ApiError(400, 'Please upload an image at least 300 × 300 pixels.')
    const buffer = await image.resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer()
    const name = `${crypto.randomUUID()}.webp`
    const url = await supabase.uploadImage(name, buffer)
    res.status(201).json({ url })
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(400, 'That image could not be processed. Please try another file.')
  }
}))

async function getOrderWithItems(id) {
  const rows = await supabase.select('orders', `select=*&id=eq.${id}&limit=1`)
  if (!rows.length) return null
  const items = await supabase.select('order_items', `select=*&order_id=eq.${id}&order=id.asc`)
  return orderJson(rows[0], items)
}
adminRouter.get('/orders', requireAdmin, asyncHandler(async (req, res) => {
  const orders = await supabase.select('orders', 'select=*&order=id.desc&limit=300')
  if (!orders.length) return res.json({ orders: [] })
  const ids = `(${orders.map(order => order.id).join(',')})`
  const items = await supabase.select('order_items', `select=*&order_id=in.${ids}&order=id.asc`)
  const grouped = new Map()
  for (const item of items) {
    if (!grouped.has(item.order_id)) grouped.set(item.order_id, [])
    grouped.get(item.order_id).push(item)
  }
  res.json({ orders: orders.map(order => orderJson(order, grouped.get(order.id) || [])) })
}))
const statusSchema = z.object({ status: z.enum(['new', 'confirmed', 'shipped', 'delivered', 'cancelled']) })
adminRouter.patch('/orders/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new ApiError(404, 'Order not found.')
  const { status } = statusSchema.parse(req.body)
  const changed = await supabase.rpc('update_shop_order_status', { p_order_id: id, p_status: status })
  if (!changed) throw new ApiError(404, 'Order not found.')
  res.json({ order: await getOrderWithItems(id) })
}))
