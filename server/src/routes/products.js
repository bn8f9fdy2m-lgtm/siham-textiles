import { Router } from 'express'
import { supabase } from '../supabase.js'
import { ApiError, asyncHandler, productJson } from '../lib.js'

export const productsRouter = Router()

productsRouter.get('/', asyncHandler(async (req, res) => {
  const rows = await supabase.select('products', 'select=*&active=eq.true&order=sort_order.asc,id.asc')
  res.set('Cache-Control', 'public, max-age=20, stale-while-revalidate=120')
  res.json({ products: rows.map(productJson) })
}))

productsRouter.get('/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) throw new ApiError(404, 'Product not found.')
  const rows = await supabase.select('products', `select=*&id=eq.${id}&active=eq.true&limit=1`)
  if (!rows.length) throw new ApiError(404, 'Product not found.')
  res.set('Cache-Control', 'public, max-age=20, stale-while-revalidate=120')
  res.json({ product: productJson(rows[0]) })
}))
