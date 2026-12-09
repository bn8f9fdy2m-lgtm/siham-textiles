import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { isLikelySecret } from './totp.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const SERVER_ROOT = path.resolve(__dirname, '..')
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..')

dotenv.config({ path: path.join(SERVER_ROOT, '.env') })

export const NODE_ENV = process.env.NODE_ENV || 'development'
export const IS_PROD = NODE_ENV === 'production'

export const PORT = Number(process.env.PORT || 4000)
export const TRUST_PROXY =
  process.env.TRUST_PROXY === undefined
    ? IS_PROD
      ? 1
      : 0
    : Number(process.env.TRUST_PROXY)

export const DATA_DIR = path.resolve(SERVER_ROOT, process.env.DATA_DIR || 'data')
export const UPLOAD_DIR = path.resolve(SERVER_ROOT, process.env.UPLOAD_DIR || 'uploads')
export const CLIENT_DIST = path.resolve(PROJECT_ROOT, 'client', 'dist')
export const DB_PATH = path.join(DATA_DIR, 'siham.db')

// Serverless platforms (Vercel) mount the project read-only. Only create the
// local data/upload folders when we are actually running on a writable host.
const SERVERLESS = Boolean(process.env.VERCEL || process.env.VERCEL_ENV)
if (!SERVERLESS) {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 })
  fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o750 })

  // Keep local secret files private even if they were created with a wider mode.
  try {
    fs.chmodSync(path.join(SERVER_ROOT, '.env'), 0o600)
  } catch {
    // The file may not exist yet.
  }
  try {
    fs.chmodSync(UPLOAD_DIR, 0o750)
  } catch {
    // Best effort on platforms without POSIX permissions.
  }
}

export const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim()
export const ADMIN_PASSWORD_HASH = (process.env.ADMIN_PASSWORD_HASH || '').trim()
export const ADMIN_TOTP_SECRET = (process.env.ADMIN_TOTP_SECRET || '').trim().toUpperCase()
export const TOTP_REQUIRED = Boolean(ADMIN_TOTP_SECRET)
export const JWT_SECRET = (process.env.JWT_SECRET || '').trim()
export const ADMIN_SESSION_HOURS = Number(process.env.ADMIN_SESSION_HOURS || 12)
export const DELIVERY_FEE_CENTS = Number(process.env.DELIVERY_FEE_CENTS || 0)
export const STORE_PHONE = process.env.STORE_PHONE || '+251-928414394'
export const STORE_WHATSAPP = process.env.STORE_WHATSAPP || '251928414394'
export const STORE_EMAIL = process.env.STORE_EMAIL || 'hello@sihamtextiles.com'
export const STORE_CITY = process.env.STORE_CITY || 'Addis Ababa'
const supabaseUrlRaw = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '')
const supabaseKeyRaw = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
export const SUPABASE_CONFIGURED = Boolean(supabaseUrlRaw && supabaseKeyRaw)
// Local development can run without a Supabase project. Production cannot,
// except on Vercel where we serve a small read-only catalogue until the
// Supabase environment variables are added.
export const SUPABASE_LOCAL = !IS_PROD && !SUPABASE_CONFIGURED
export const SUPABASE_FALLBACK = IS_PROD && !SUPABASE_CONFIGURED
export const SUPABASE_URL = SUPABASE_LOCAL ? `http://127.0.0.1:${PORT}` : supabaseUrlRaw
export const SUPABASE_SERVICE_ROLE_KEY = supabaseKeyRaw
export const SUPABASE_STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'product-images'

const weakPasswords = new Set([
  ['siham', 'admin'].join('-'),
  'password',
  'password123',
  'changeme',
  ['change', 'this', 'to', 'a', 'long', 'unique', 'password'].join('-'),
])

if (!ADMIN_PASSWORD_HASH && !ADMIN_PASSWORD) {
  throw new Error(
    'Set ADMIN_PASSWORD_HASH (preferred) or ADMIN_PASSWORD in server/.env. Run "npm run hash-password -- \\"your password\\"" to create a hash.',
  )
}
if (ADMIN_PASSWORD && ADMIN_PASSWORD.length < 12) {
  throw new Error('ADMIN_PASSWORD must be at least 12 characters. Use a long, unique password.')
}
if (ADMIN_PASSWORD && weakPasswords.has(ADMIN_PASSWORD.toLowerCase())) {
  throw new Error('ADMIN_PASSWORD is a known weak value. Choose a long, unique password.')
}
if (ADMIN_PASSWORD_HASH && !/^\$2[aby]\$\d{2}\$/.test(ADMIN_PASSWORD_HASH)) {
  throw new Error('ADMIN_PASSWORD_HASH must be a bcrypt hash. Run "npm run hash-password" to create one.')
}
if (!ADMIN_PASSWORD_HASH && IS_PROD) {
  console.warn('[config] Prefer ADMIN_PASSWORD_HASH over a plaintext ADMIN_PASSWORD in server/.env.')
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in server/.env.')
}
if (TOTP_REQUIRED && !isLikelySecret(ADMIN_TOTP_SECRET)) {
  throw new Error('ADMIN_TOTP_SECRET is not a valid base32 secret. Run "npm run totp" to create one.')
}

export const config = {
  NODE_ENV,
  IS_PROD,
  PORT,
  TRUST_PROXY,
  DATA_DIR,
  UPLOAD_DIR,
  CLIENT_DIST,
  DB_PATH,
  ADMIN_PASSWORD,
  ADMIN_PASSWORD_HASH,
  ADMIN_TOTP_SECRET,
  TOTP_REQUIRED,
  JWT_SECRET,
  ADMIN_SESSION_HOURS,
  DELIVERY_FEE_CENTS,
  STORE_PHONE,
  STORE_WHATSAPP,
  STORE_EMAIL,
  STORE_CITY,
  SUPABASE_LOCAL,
  SUPABASE_FALLBACK,
  SUPABASE_CONFIGURED,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_STORAGE_BUCKET,
}
