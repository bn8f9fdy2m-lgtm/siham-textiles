export class ApiError extends Error {
  constructor(message, status = 0, field = undefined) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

const API_BASE = import.meta.env.VITE_API_BASE || ''
async function request(path, { method = 'GET', body, headers, signal } = {}) {
  const options = {
    method,
    credentials: 'include',
    headers: { Accept: 'application/json', ...headers },
    signal,
  }

  if (body instanceof FormData) {
    options.body = body
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(API_BASE + path, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the house. Please check your connection.', 0)
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message || `Something went wrong (${response.status}).`,
      response.status,
      data?.error?.field,
    )
  }

  return data
}

export const api = {
  getProducts: (signal) => request('/api/products', { signal }),
  getConfig: (signal) => request('/api/config', { signal }),
  createOrder: (order) => request('/api/orders', { method: 'POST', body: order }),
  trackOrder: (orderNumber, phone) =>
    request('/api/orders/track', { method: 'POST', body: { orderNumber, phone } }),

  admin: {
    loginConfig: () => request('/api/admin/login-config'),
    login: (password, code) =>
      request('/api/admin/login', {
        method: 'POST',
        body: code ? { password, code } : { password },
      }),
    logout: () => request('/api/admin/logout', { method: 'POST' }),
    me: () => request('/api/admin/me'),
    stats: () => request('/api/admin/stats'),
    products: () => request('/api/admin/products'),
    createProduct: (product) =>
      request('/api/admin/products', { method: 'POST', body: product }),
    updateProduct: (id, patch) =>
      request(`/api/admin/products/${id}`, { method: 'PATCH', body: patch }),
    archiveProduct: (id) =>
      request(`/api/admin/products/${id}`, { method: 'DELETE' }),
    uploadImage: (file) => {
      const form = new FormData()
      form.append('image', file)
      return request('/api/admin/upload', { method: 'POST', body: form })
    },
    orders: () => request('/api/admin/orders'),
    updateOrder: (id, status) =>
      request(`/api/admin/orders/${id}`, { method: 'PATCH', body: { status } }),
  },
}
