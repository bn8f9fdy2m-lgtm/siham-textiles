const etbFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function money(cents) {
  const value = Number(cents || 0) / 100
  return `Br ${etbFormatter.format(value)}`
}

export function discountPercent(priceCents, compareAtCents) {
  if (!compareAtCents || compareAtCents <= priceCents) return 0
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100)
}

export function parseDbDate(value) {
  if (!value) return null
  const iso = String(value).includes('T') ? value : String(value).replace(' ', 'T') + 'Z'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value, options = {}) {
  const date = parseDbDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatDateTime(value) {
  const date = parseDbDate(value)
  if (!date) return '-'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function classNames(...values) {
  return values.filter(Boolean).join(' ')
}

export function waLink(number, message = '') {
  const clean = String(number || '').replace(/[^\d]/g, '')
  return `https://wa.me/${clean}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

export function phoneHref(phone) {
  return `tel:${String(phone || '').replace(/[^\d+]/g, '')}`
}

export function safeReadCart() {
  try {
    const raw = localStorage.getItem('siham_cart_v1')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item) =>
          Number.isInteger(item?.productId) &&
          Number.isInteger(item?.quantity) &&
          item.quantity > 0,
      )
      .slice(0, 20)
  } catch {
    return []
  }
}

export function safeWriteCart(cart) {
  try {
    localStorage.setItem('siham_cart_v1', JSON.stringify(cart))
  } catch {
    // Storage can be unavailable in private browsing; the bag still works in-session.
  }
}

export function safeReadWishlist() {
  try {
    const raw = localStorage.getItem('siham_wishlist_v1')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id) => Number.isInteger(id)).slice(0, 60)
  } catch {
    return []
  }
}

export function safeWriteWishlist(wishlist) {
  try {
    localStorage.setItem('siham_wishlist_v1', JSON.stringify(wishlist))
  } catch {
    // Storage can be unavailable in private browsing; likes still work in-session.
  }
}

export function isEthiopianMobile(value) {
  const digits = String(value || '').replace(/[^\d+]/g, '')
  return /^(?:\+251|251|0)?[79]\d{8}$/.test(digits)
}
