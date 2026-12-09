import bcrypt from 'bcryptjs'

const password = process.argv[2]

if (!password || password.length < 10) {
  console.error('Usage: npm run hash-password -- "a long unique password"')
  console.error('Use at least 10 characters.')
  process.exit(1)
}

const hash = bcrypt.hashSync(password, 12)
console.log('')
console.log('Add this line to server/.env, replacing ADMIN_PASSWORD:')
console.log('')
console.log(`ADMIN_PASSWORD_HASH=${hash}`)
console.log('')
console.log('Then remove ADMIN_PASSWORD from server/.env and restart the server.')
console.log('')
