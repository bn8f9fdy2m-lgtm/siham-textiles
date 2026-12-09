import { ApiError } from './lib.js'
import { fallbackProducts } from './catalog-fallback.js'
import {
  SUPABASE_URL as url,
  SUPABASE_SERVICE_ROLE_KEY as key,
  SUPABASE_STORAGE_BUCKET as bucket,
  SUPABASE_LOCAL,
  SUPABASE_FALLBACK,
} from './config.js'

if (!SUPABASE_LOCAL && !SUPABASE_FALLBACK && (!url || !key)) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.')
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  let response
  try {
    response = await fetch(`${url}${path}`, {
      method,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(503, 'The shop is temporarily unavailable. Please try again.')
  }
  const text = await response.text()
  let data
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!response.ok) {
    console.error(`[supabase] ${method} ${path} returned ${response.status}: ${text.slice(0, 500)}`)
    if (typeof data === 'object' && /PRODUCT_(UNAVAILABLE|OUT_OF_STOCK)|RESTOCK_FAILED/.test(`${data?.message} ${data?.details}`)) {
      const message = data.message === 'RESTOCK_FAILED'
        ? `Cannot reopen this order: ${data.details || 'a piece'} is out of stock.`
        : data.message === 'PRODUCT_UNAVAILABLE'
          ? 'One of the pieces in your bag is no longer available.'
          : `${data.details || 'A piece'} is sold out or has fewer pieces available.`
      throw new ApiError(409, message)
    }
    throw new ApiError(503, 'The shop is temporarily unavailable. Please try again.')
  }
  return data
}

const remoteSupabase = {
  select(table, query) { return request(`/rest/v1/${table}?${query}`) },
  insert(table, rows, query = 'select=*') {
    return request(`/rest/v1/${table}?${query}`, { method: 'POST', body: rows, headers: { Prefer: 'return=representation' } })
  },
  upsert(table, rows) {
    return request(`/rest/v1/${table}?on_conflict=id&select=*`, { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=representation' } })
  },
  update(table, query, values) {
    return request(`/rest/v1/${table}?${query}`, { method: 'PATCH', body: values, headers: { Prefer: 'return=representation' } })
  },
  rpc(name, args) { return request(`/rest/v1/rpc/${name}`, { method: 'POST', body: args }) },
  async uploadImage(name, buffer, allowReplace = false) {
    const response = await fetch(`${url}/storage/v1/object/${bucket}/${name}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'image/webp', 'x-upsert': String(allowReplace) },
      body: buffer,
    })
    if (!response.ok) {
      const detail = await response.text()
      console.error(`[supabase storage] ${response.status}: ${detail.slice(0, 500)}`)
      throw new ApiError(503, 'The image could not be saved. Please try again.')
    }
    return `${url}/storage/v1/object/public/${bucket}/${name}`
  },
  async deleteImage(name) {
    await request(`/storage/v1/object/${bucket}`, { method: 'DELETE', body: { prefixes: [name] } })
  },
  async health() {
    await request('/rest/v1/products?select=id&limit=1')
    return true
  },
}

// Used on Vercel when Supabase has not been connected yet. Reads stay useful
// (the storefront shows the seed catalogue) while writes fail with a clear,
// non-technical message instead of crashing the function.
const fallbackSupabase = {
  async select(table) {
    if (table === 'products') return fallbackProducts.filter((row) => row.active)
    return []
  },
  async insert() {
    throw new ApiError(503, 'The shop is not connected to a database yet.')
  },
  async upsert() {
    throw new ApiError(503, 'The shop is not connected to a database yet.')
  },
  async update() {
    throw new ApiError(503, 'The shop is not connected to a database yet.')
  },
  async rpc() {
    throw new ApiError(503, 'The shop is not connected to a database yet.')
  },
  async uploadImage() {
    throw new ApiError(503, 'Image uploads are unavailable until the shop is connected.')
  },
  async deleteImage() {
    throw new ApiError(503, 'Image uploads are unavailable until the shop is connected.')
  },
  async health() {
    return true
  },
}

let adapter = remoteSupabase
if (SUPABASE_LOCAL) {
  const { createLocalSupabase } = await import('./supabase-local.js')
  adapter = createLocalSupabase(url)
  console.log('[supabase] No project configured, using the local SQLite store for development.')
} else if (SUPABASE_FALLBACK) {
  adapter = fallbackSupabase
  console.log('[supabase] No project configured, serving the read-only seed catalogue.')
}

export const supabase = adapter

export function supabaseImageName(imageUrl) {
  if (!imageUrl) return null
  try {
    const parsed = new URL(imageUrl)
    const prefix = SUPABASE_LOCAL
      ? '/uploads/'
      : `/storage/v1/object/public/${bucket}/`
    if (parsed.origin !== url || !parsed.pathname.startsWith(prefix)) return null
    const name = decodeURIComponent(parsed.pathname.slice(prefix.length))
    return /^[a-f0-9-]+\.webp$/i.test(name) ? name : null
  } catch {
    return null
  }
}
