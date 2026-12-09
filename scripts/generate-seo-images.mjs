// Generates the social share card and Apple touch icon from inline SVG.
// Run with: node scripts/generate-seo-images.mjs   (uses the server's sharp)
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const sharp = require('../server/node_modules/sharp')
const outDir = path.join(here, '..', 'client', 'public')

const serif = "'Didot', 'Bodoni 72', 'Baskerville', Georgia, serif"
const sans = "'Helvetica Neue', Helvetica, Arial, sans-serif"

const ogSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#faf6ee"/>
      <stop offset="1" stop-color="#efe6d5"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="40" y="40" width="1120" height="550" fill="none" stroke="#cbbfa8" stroke-width="2"/>
  <text x="600" y="300" text-anchor="middle" font-family="${serif}" font-size="112" fill="#171512" letter-spacing="1">Siham Textiles<tspan fill="#a9834a">.</tspan></text>
  <rect x="540" y="340" width="120" height="2" fill="#a9834a"/>
  <text x="600" y="402" text-anchor="middle" font-family="${sans}" font-size="24" letter-spacing="7" fill="#4c4841">DIRAC &amp; ABAYA ATELIER</text>
  <text x="600" y="446" text-anchor="middle" font-family="${sans}" font-size="22" letter-spacing="6" fill="#7a7468">ADDIS ABABA</text>
</svg>`

const iconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <rect width="180" height="180" rx="90" fill="#171512"/>
  <text x="90" y="127" text-anchor="middle" font-family="${serif}" font-size="112" font-weight="500" fill="#f8f3e9">S</text>
</svg>`

await sharp(Buffer.from(ogSvg)).png().toFile(path.join(outDir, 'og-image.png'))
await sharp(Buffer.from(iconSvg)).png().toFile(path.join(outDir, 'apple-touch-icon.png'))
console.log('Wrote client/public/og-image.png and client/public/apple-touch-icon.png')
