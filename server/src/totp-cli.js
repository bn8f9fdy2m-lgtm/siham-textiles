import { generateSecret, otpauthUrl } from './totp.js'

const secret = generateSecret()

console.log('')
console.log('Siham Textiles and Textiles: studio two-step login')
console.log('')
console.log('1. Add this line to server/.env:')
console.log('')
console.log(`   ADMIN_TOTP_SECRET=${secret}`)
console.log('')
console.log('2. Add the account to your authenticator app with this link:')
console.log('')
console.log(`   ${otpauthUrl({
  secret,
  issuer: 'Siham Textiles and Textiles',
  account: 'studio',
})}`)
console.log('')
console.log('3. Restart the server. Sign-in will then ask for the 6 digit code.')
console.log('')
console.log('Keep this secret private. Anyone with it can generate codes.')
console.log('')
