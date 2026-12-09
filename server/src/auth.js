import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  ADMIN_PASSWORD,
  ADMIN_PASSWORD_HASH,
  ADMIN_SESSION_HOURS,
  IS_PROD,
  JWT_SECRET,
} from './config.js'
import { ApiError } from './lib.js'

export const ADMIN_COOKIE = 'siham_admin'
const ISSUER = 'siham textiles'

// Prefer a bcrypt hash from the environment. If only a plaintext password is
// configured, hash it once at boot. Comparing against a hash keeps login checks
// constant-time and means the plaintext password is never used during request
// handling or written to the database.
const passwordHash = ADMIN_PASSWORD_HASH || bcrypt.hashSync(ADMIN_PASSWORD, 12)

export async function verifyAdminPassword(candidate) {
  if (typeof candidate !== 'string') return false
  return bcrypt.compare(candidate, passwordHash)
}

export function signAdminToken() {
  return jwt.sign({ role: 'admin' }, JWT_SECRET, {
    issuer: ISSUER,
    audience: 'siham textiles-admin',
    expiresIn: `${ADMIN_SESSION_HOURS}h`,
  })
}

export function setAdminCookie(res, token) {
  res.cookie(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_HOURS * 60 * 60 * 1000,
  })
}

export function clearAdminCookie(res) {
  res.clearCookie(ADMIN_COOKIE, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/',
  })
}

export function requireAdmin(req, res, next) {
  const token = req.cookies?.[ADMIN_COOKIE]
  if (!token) return next(new ApiError(401, 'Please sign in to the studio.'))

  try {
    req.admin = jwt.verify(token, JWT_SECRET, {
      issuer: ISSUER,
      audience: 'siham textiles-admin',
    })
    return next()
  } catch {
    clearAdminCookie(res)
    return next(new ApiError(401, 'Your session has expired. Please sign in again.'))
  }
}

/**
 * Cookie-authenticated mutations need an origin check in addition to
 * SameSite=Strict. This blocks cross-site form/fetch submissions that would
 * otherwise ride on a staff member's session.
 */
export function adminOriginGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()

  const origin = req.get('origin')
  if (!origin) return next() // Non-browser API clients; still requires the auth cookie.

  const proto = (req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim()
  const host = (req.get('x-forwarded-host') || req.get('host')).split(',')[0].trim()
  const expected = `${proto}://${host}`

  if (origin !== expected) {
    return next(new ApiError(403, 'Request origin is not allowed.'))
  }
  return next()
}
