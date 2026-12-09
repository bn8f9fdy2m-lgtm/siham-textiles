import { Router } from 'express'
import { z } from 'zod'
import { supabase } from '../supabase.js'
import { DELIVERY_FEE_CENTS } from '../config.js'
import { ApiError, asyncHandler, makeOrderNumber, normalizePhone } from '../lib.js'

export const ordersRouter = Router()

const orderSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(80),
  phone: z.string().trim().min(9, 'Please enter a valid phone number.').max(20),
  city: z.string().trim().min(2, 'Please choose your city.').max(60),
  address: z.string().trim().min(5, 'Please add your delivery address.').max(240),
  fulfillment: z.enum(['delivery', 'pickup']).optional().default('delivery'),
  note: z.string().trim().max(500).optional().default(''),
  paymentMethod: z.enum(['cod', 'telebirr']),
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(10) })).min(1, 'Your bag is empty.').max(20),
  website: z.string().max(0).optional().default(''),
})

ordersRouter.post('/track', asyncHandler(async (req, res) => {
  const lookup = z.object({
    orderNumber: z.string().trim().min(4, 'Enter your order number.').max(30),
    phone: z.string().trim().min(9, 'Enter the phone number used for the order.').max(20),
  }).parse(req.body)
  const phone = normalizePhone(lookup.phone)
  if (!phone) throw new ApiError(400, 'Please enter a valid Ethiopian mobile number (09… or 07…).')
  const orderNumber = lookup.orderNumber.trim().toUpperCase()
  const found = await supabase.select('orders', `select=*&order_number=eq.${encodeURIComponent(orderNumber)}&limit=1`)
  const order = found[0]
  if (!order || order.phone !== phone) throw new ApiError(404, 'We could not find that order. Check the order number and the phone used when ordering.')
  const items = await supabase.select('order_items', `select=*&order_id=eq.${order.id}&order=id.asc`)
  res.set('Cache-Control', 'no-store')
  res.json({ order: {
    orderNumber: order.order_number, status: order.status, city: order.city,
    address: order.address,
    fulfillment: order.address?.startsWith('Pickup:') ? 'pickup' : 'delivery',
    paymentMethod: order.payment_method, subtotalCents: order.subtotal_cents,
    deliveryCents: order.delivery_cents, totalCents: order.total_cents,
    createdAt: order.created_at, updatedAt: order.updated_at,
    items: items.map(item => ({ name: item.name, quantity: item.quantity, lineTotalCents: item.line_total_cents })),
  } })
}))

ordersRouter.post('/', asyncHandler(async (req, res) => {
  const order = orderSchema.parse(req.body)
  if (order.website) throw new ApiError(400, 'Order could not be placed.')
  const isPickup = order.fulfillment === 'pickup'
  const city = isPickup ? 'Addis Ababa' : order.city
  const address = isPickup ? 'Pickup: Merkato, Military Tera' : order.address
  const deliveryCents = isPickup ? 0 : DELIVERY_FEE_CENTS
  const phone = normalizePhone(order.phone)
  if (!phone) throw new ApiError(400, 'Please enter a valid Ethiopian mobile number (09… or 07…).')
  const quantities = new Map()
  for (const item of order.items) quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity)
  if ([...quantities.values()].reduce((sum, qty) => sum + qty, 0) > 50) {
    throw new ApiError(400, 'Please contact us for orders of more than 50 pieces.')
  }
  const orderNumber = makeOrderNumber()
  let created
  try {
    created = await supabase.rpc('place_shop_order', {
      p_order_number: orderNumber, p_customer_name: order.customerName, p_phone: phone,
      p_city: city, p_address: address, p_note: order.note,
      p_payment_method: order.paymentMethod, p_delivery_cents: deliveryCents,
      p_items: [...quantities].map(([productId, quantity]) => ({ productId, quantity })),
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) throw error
    throw error
  }
  const items = created.items || []
  console.log(`[order] ${orderNumber} · ${items.length} line(s) · ${created.total_cents / 100} ETB · ${city}`)
  res.status(201).json({ order: {
    orderNumber, customerName: order.customerName, phone, city, address,
    fulfillment: order.fulfillment,
    paymentMethod: order.paymentMethod, subtotalCents: created.subtotal_cents,
    deliveryCents: created.delivery_cents, totalCents: created.total_cents,
    items: items.map(item => ({ name: item.name, quantity: item.quantity, lineTotalCents: item.line_total_cents })),
  } })
}))
