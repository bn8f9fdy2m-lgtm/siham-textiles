import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { DB_PATH, DATA_DIR } from './config.js'
import { seedProducts } from './seed.js'

const isNew = !fs.existsSync(DB_PATH)

export const db = new DatabaseSync(DB_PATH)

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  PRAGMA temp_store = MEMORY;
  PRAGMA cache_size = -20000;
  PRAGMA wal_autocheckpoint = 1000;
  PRAGMA secure_delete = ON;
  PRAGMA trusted_schema = OFF;

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    compare_at_cents INTEGER CHECK (compare_at_cents IS NULL OR compare_at_cents >= 0),
    image_url TEXT,
    category TEXT NOT NULL DEFAULT 'New Arrival',
    stock INTEGER NOT NULL DEFAULT 1 CHECK (stock >= 0),
    sold_out INTEGER NOT NULL DEFAULT 0 CHECK (sold_out IN (0, 1)),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('cod', 'telebirr')),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
    subtotal_cents INTEGER NOT NULL,
    delivery_cents INTEGER NOT NULL DEFAULT 0,
    total_cents INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    line_total_cents INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_products_active_sort ON products(active, sort_order, id);
  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
`)

try {
  fs.chmodSync(DATA_DIR, 0o700)
  fs.chmodSync(DB_PATH, 0o600)
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(DB_PATH + suffix)) fs.chmodSync(DB_PATH + suffix, 0o600)
  }
} catch {
  // File permissions are best-effort; the systemd unit also sets a strict umask.
}

export function seedIfEmpty() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get()
  if (count > 0) return

  const insert = db.prepare(`
    INSERT INTO products
      (name, description, price_cents, compare_at_cents, image_url, category, stock, sold_out, active, sort_order)
    VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 1, ?)
  `)

  db.exec('BEGIN')
  try {
    for (const p of seedProducts) {
      insert.run(
        p.name,
        p.description,
        p.priceCents,
        p.compareAtCents,
        p.category,
        p.stock,
        p.soldOut,
        p.sortOrder,
      )
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }

  if (isNew) {
    console.log(`[db] Created database at ${DB_PATH} and seeded ${seedProducts.length} preview products.`)
  }
}

seedIfEmpty()

export function closeDatabase() {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);')
  } catch {
    // Ignore checkpoint errors during shutdown.
  }
  db.close()
}
