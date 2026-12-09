import { db, seedIfEmpty } from './db.js'
import { seedProducts } from './seed.js'

seedIfEmpty()

const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get()
console.log(`[seed] ${count} products in the database.`)
if (count === seedProducts.length) {
  console.log('[seed] Preview catalogue is ready. Edit names, prices and photos in /admin.')
}
