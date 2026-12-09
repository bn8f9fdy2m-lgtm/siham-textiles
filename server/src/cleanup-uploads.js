import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DB_PATH, UPLOAD_DIR } from './config.js'

if (!fs.existsSync(DB_PATH)) {
  console.error(`[cleanup] Database not found at ${DB_PATH}`)
  process.exit(1)
}

if (!fs.existsSync(UPLOAD_DIR)) {
  console.log('[cleanup] No uploads directory, nothing to do.')
  process.exit(0)
}

const db = new DatabaseSync(DB_PATH, { readOnly: true })
let referenced
try {
  referenced = new Set(
    db
      .prepare('SELECT image_url FROM products WHERE image_url IS NOT NULL')
      .all()
      .map((row) => path.basename(row.image_url)),
  )
} finally {
  db.close()
}

let removed = 0
for (const name of fs.readdirSync(UPLOAD_DIR)) {
  if (name === '.gitkeep') continue
  if (referenced.has(name)) continue
  if (!/^[a-f0-9-]+\.webp$/i.test(name)) continue
  fs.unlinkSync(path.join(UPLOAD_DIR, name))
  removed += 1
}

console.log(`[cleanup] Kept ${referenced.size} referenced image(s), removed ${removed} orphaned file(s).`)
