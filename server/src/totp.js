import crypto from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function encodeBase32(buffer) {
  let bits = 0
  let value = 0
  let output = ''
  for (const byte of buffer) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31]
  return output
}

export function decodeBase32(input) {
  const clean = String(input || '').toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes = []
  for (const char of clean) {
    const index = ALPHABET.indexOf(char)
    if (index === -1) continue
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function generateSecret(bytes = 20) {
  return encodeBase32(crypto.randomBytes(bytes))
}

export function isLikelySecret(secret) {
  const clean = String(secret || '').toUpperCase().replace(/[^A-Z2-7]/g, '')
  return clean.length >= 16 && decodeBase32(clean).length >= 10
}

export function hotp(secret, counter) {
  const key = decodeBase32(secret)
  if (!key.length) return ''
  const buffer = Buffer.alloc(8)
  buffer.writeBigUInt64BE(BigInt(counter))
  const digest = crypto.createHmac('sha1', key).update(buffer).digest()
  const offset = digest[digest.length - 1] & 0x0f
  const code =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff)
  return String(code % 1_000_000).padStart(6, '0')
}

/**
 * Returns the matched time step, or null. Returning the step lets the caller
 * reject a code that has already been used in the same 30 second window.
 */
export function verifyTotp(secret, token, { window = 1, step = 30, now = Date.now() } = {}) {
  if (!secret || !/^\d{6}$/.test(String(token || ''))) return null
  const counter = Math.floor(now / 1000 / step)
  for (let offset = -window; offset <= window; offset += 1) {
    const candidate = counter + offset
    if (hotp(secret, candidate) === token) return candidate
  }
  return null
}

export function otpauthUrl({ secret, issuer, account }) {
  const label = encodeURIComponent(`${issuer}:${account}`)
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  })
  return `otpauth://totp/${label}?${params.toString()}`
}
