import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DB_PATH, PROJECT_ROOT, UPLOAD_DIR } from './config.js'

const BACKUP_ROOT = path.resolve(PROJECT_ROOT, process.env.BACKUP_DIR || 'backups')
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 14)

function stamp(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19)
}

function prune() {
  if (!fs.existsSync(BACKUP_ROOT) || !Number.isFinite(KEEP_DAYS) || KEEP_DAYS <= 0) return 0
  const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000
  let removed = 0
  for (const entry of fs.readdirSync(BACKUP_ROOT, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('siham-')) continue
    const full = path.join(BACKUP_ROOT, entry.name)
    if (fs.statSync(full).mtimeMs < cutoff) {
      fs.rmSync(full, { recursive: true, force: true })
      removed += 1
    }
  }
  return removed
}

if (!fs.existsSync(DB_PATH)) {
  console.error(`[backup] Database not found at ${DB_PATH}`)
  process.exit(1)
}

fs.mkdirSync(BACKUP_ROOT, { recursive: true, mode: 0o700 })
const targetDir = path.join(BACKUP_ROOT, `siham-${stamp()}`)
fs.mkdirSync(targetDir, { recursive: true, mode: 0o700 })

const targetDb = path.join(targetDir, 'siham.db')
const db = new DatabaseSync(DB_PATH)
try {
  db.exec(`VACUUM INTO '${targetDb.replace(/'/g, "''")}'`)
} finally {
  db.close()
}
fs.chmodSync(targetDb, 0o600)

let uploads = 0
if (fs.existsSync(UPLOAD_DIR)) {
  const targetUploads = path.join(targetDir, 'uploads')
  fs.cpSync(UPLOAD_DIR, targetUploads, { recursive: true })
  uploads = fs.readdirSync(targetUploads).filter((name) => name !== '.gitkeep').length
}

const removed = prune()
console.log(`[backup] ${targetDb}`)
console.log(`[backup] ${uploads} upload(s) copied; ${removed} old backup(s) pruned.`)
console.log('[backup] Copy this directory off the server (rsync, object storage, or your backup provider).')
