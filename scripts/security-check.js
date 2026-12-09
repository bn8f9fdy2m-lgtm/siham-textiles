import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envPath = path.join(root, 'server', '.env')
const dataDir = path.join(root, 'server', 'data')
const dbPath = path.join(dataDir, 'siham.db')
const uploadDir = path.join(root, 'server', 'uploads')
const distIndex = path.join(root, 'client', 'dist', 'index.html')

let failures = 0
let warnings = 0

function pass(label, detail = '') {
  console.log(`PASS  ${label}${detail ? `: ${detail}` : ''}`)
}

function warn(label, detail = '') {
  warnings += 1
  console.log(`WARN  ${label}${detail ? `: ${detail}` : ''}`)
}

function fail(label, detail = '') {
  failures += 1
  console.log(`FAIL  ${label}${detail ? `: ${detail}` : ''}`)
}

function modeOf(target) {
  try {
    return fs.statSync(target).mode & 0o777
  } catch {
    return null
  }
}

function checkPrivate(label, target, maximum) {
  const mode = modeOf(target)
  if (mode === null) return fail(label, 'missing')
  if ((mode & ~maximum) !== 0) {
    return fail(label, `permissions ${mode.toString(8)}, should be ${maximum.toString(8)} or stricter`)
  }
  return pass(label, mode.toString(8))
}

console.log('')
console.log('Siham Textiles and Textiles: security check')
console.log('')

if (!fs.existsSync(envPath)) {
  fail('server/.env exists')
} else {
  pass('server/.env exists')
  checkPrivate('server/.env permissions', envPath, 0o600)

  const env = fs.readFileSync(envPath, 'utf8')
  const valueOf = (key) => {
    const match = env.match(new RegExp(`^${key}=(.*)$`, 'm'))
    return match ? match[1].trim() : ''
  }

  const passwordHash = valueOf('ADMIN_PASSWORD_HASH')
  const password = valueOf('ADMIN_PASSWORD')
  if (passwordHash) {
    pass('studio password is stored as a bcrypt hash')
  } else if (password.length >= 12) {
    warn('studio password is plaintext in .env', 'run "npm run hash-password" and use ADMIN_PASSWORD_HASH')
  } else if (password) {
    fail('studio password is too short', 'use at least 12 characters')
  } else {
    fail('studio password is missing')
  }

  const jwtSecret = valueOf('JWT_SECRET')
  if (jwtSecret.length >= 32) {
    pass('JWT_SECRET length is at least 32')
  } else {
    fail('JWT_SECRET length is below 32')
  }

  if (valueOf('ADMIN_TOTP_SECRET')) {
    pass('two-step login is configured')
  } else {
    warn('two-step login is not configured', 'run "npm run totp" to add a second factor')
  }
}

checkPrivate('server/data directory permissions', dataDir, 0o700)
checkPrivate('database file permissions', dbPath, 0o600)
checkPrivate('server/uploads directory permissions', uploadDir, 0o750)

const gitignore = fs.existsSync(path.join(root, '.gitignore'))
  ? fs.readFileSync(path.join(root, '.gitignore'), 'utf8')
  : ''
for (const entry of ['server/.env', 'server/data/', 'backups/']) {
  if (gitignore.includes(entry)) pass(`.gitignore covers ${entry}`)
  else fail(`.gitignore does not cover ${entry}`)
}

const sourceFiles = []
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.vite', 'data', 'uploads', 'backups'].includes(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(js|jsx|json|md|css|html|sh|command|env|example)$/.test(entry.name)) sourceFiles.push(full)
  }
}
walk(root)

const secretPatterns = [
  /dev-only-secret-change-me/i,
  /siham-admin/,
  /replace-with-a-64-character-random-secret/,
  /change-this-to-a-long-unique-password/,
]
let leaked = false
for (const file of sourceFiles) {
  if (path.basename(file) === '.env.example') continue
  if (path.basename(file) === 'security-check.js') continue
  const text = fs.readFileSync(file, 'utf8')
  for (const pattern of secretPatterns) {
    if (pattern.test(text)) {
      leaked = true
      fail('possible hardcoded secret', path.relative(root, file))
    }
  }
}
if (!leaked) pass('no known hardcoded secret values in source')

if (fs.existsSync(distIndex)) pass('production build exists')
else warn('production build is missing', 'run "npm run build" before deploying')

if (fs.existsSync(path.join(root, 'server', 'package-lock.json')) &&
    fs.existsSync(path.join(root, 'client', 'package-lock.json'))) {
  pass('dependency lockfiles are present')
} else {
  fail('dependency lockfiles are missing')
}

console.log('')
if (failures) {
  console.log(`${failures} problem(s) need attention, ${warnings} warning(s).`)
  process.exit(1)
}
console.log(`All checks passed, ${warnings} warning(s).`)
