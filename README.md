# siham textiles and Textiles

A complete dirac and abaya atelier storefront and private order studio for siham textiles and Textiles, built around a warm editorial direction: blush and cream, a serif wordmark, generous white space, coral accents, and a two-column product grid on mobile.

- **Storefront:** collection filters, quick-add, product detail, search, WhatsApp contact, bag drawer, delivery checkout, and order confirmation.
- **Studio:** password-protected admin at `/admin` for product names, photographs, prices, stock, visibility, and order status.
- **Money:** every price is stored as integer santim and displayed in **Ethiopian Birr (ETB)**.
- **Catalogue:** six clearly labelled placeholder pieces (`Piece 01` to `Piece 06`) with fabric-tone illustrated placeholders, ready for the real photographs and names.

---

## Stack

| Layer | Choice |
| --- | --- |
| Server | Node.js 22.13+ / 24, Express 4 |
| Database | Supabase Postgres (service role used only by the server) |
| Product images | Supabase Storage (`product-images` bucket) |
| Client | React 19, Vite 6, hand-written CSS |
| Images | `sharp` resize + WebP re-encode, metadata stripped |
| Auth | bcrypt password hash + JWT in an `HttpOnly`, `SameSite=Strict` cookie |
| Security | Helmet/CSP, HSTS, rate limits, Zod validation, server-only database access, row-level security |
| Fonts | Normal Apple system font (SF Pro), with no third-party font requests |

The backend connects to Supabase over HTTPS. No database driver or client-side Supabase key is used.

---

## Local development

### Quick start on this Mac

In Finder, open the `siham textiles-and-textiles` folder and double-click **Start Siham.command**. A Terminal window opens, the site starts, and your browser opens at `http://localhost:5173`.

- Keep the Terminal window open while you use the site.
- Press `Control+C` in that window to stop the site.
- Double-clicking the file again simply reopens the site if it is already running.

If macOS warns that the file cannot be opened, right-click it, choose **Open**, and confirm once.

### Requirements

- Node.js **22.13 or newer** (Node 24 recommended)
- npm

> On this Mac Node was installed locally at `~/.local/node`. If `node` is not found, run `export PATH="$HOME/.local/node/bin:$PATH"` first.

### First run

```bash
cd siham textiles-and-textiles
npm run setup
cp server/.env.example server/.env
```

Edit `server/.env` and set at least:

```dotenv
NODE_ENV=development
PORT=4000
ADMIN_PASSWORD=choose-a-studio-password
JWT_SECRET=any-long-random-local-string
TRUST_PROXY=0
# Optional in development. Leave both empty to use the local SQLite store.
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
SUPABASE_STORAGE_BUCKET=product-images
```

Create a Supabase project, run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor, then copy the project URL and service role key into `server/.env`. Keep the service role key on the server; never put it in client code or commit it. Generate the JWT secret with `openssl rand -hex 32`.

In development, leaving `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` empty uses the local SQLite database and `server/uploads` folder, so the site runs without a cloud project. Production still requires both values.

To carry the current local catalogue, orders, and uploaded product photos into Supabase, back up the project and run `npm run migrate-supabase`. The migration preserves record IDs and can be rerun if needed. Keep the SQLite backup until the migrated catalogue and orders have been reviewed.

Start both processes:

```bash
npm run dev
```

| URL | Purpose |
| --- | --- |
| http://localhost:5173 | Storefront |
| http://localhost:5173/admin | Studio sign-in |
| http://localhost:4000/api/health | API health check |

The API binds to `127.0.0.1:4000`; Vite proxies `/api` to it in development. Without Supabase credentials, images are served from `server/uploads`.

### Studio access

- URL: `http://localhost:5173/admin`
- Password: the value of `ADMIN_PASSWORD` in `server/.env`
- Sessions last 12 hours by default (`ADMIN_SESSION_HOURS`)

The supplied local file uses a preset development password. Change it before any public deployment.

---

## The placeholder catalogue

The shop is intentionally seeded with **no real product names or photographs**:

- `Piece 01`: New Arrival, Br 9,000 (was Br 10,000), 4 in stock
- `Piece 02`: New Arrival, Br 9,000 (was Br 10,000), sold out
- `Piece 03`: New Arrival, Br 8,500, 6 in stock
- `Piece 04`: New Arrival, Br 12,000, 3 in stock
- `Piece 05`: Limited, Br 14,500, sold out
- `Piece 06`: New Arrival, Br 7,800, 8 in stock

Each description says photography and the final name are coming soon. Placeholder cards use the same fabric tones and motif as the brand direction, so the layout is complete before the real imagery arrives.

### Replacing placeholders

1. Sign in at `/admin`.
2. Choose **Edit** on a piece.
3. Enter the real name, category, description, price, compare-at price (optional), and stock.
4. Upload a photograph (JPG/PNG/WebP, up to 5 MB). It is resized, converted to WebP, and stored in the Supabase Storage bucket.
5. Toggle **Visible in shop** and **Mark sold out** as needed.
6. Save. The storefront updates on its next refresh.

Use **Add a piece** to create additional products, and **Hide** to remove one from the storefront without deleting its order history.

---

## How ordering works

- Cash on delivery and Telebirr are offered; payment is confirmed by phone, not charged online.
- Orders are validated on the server: customer details, Ethiopian mobile number, product availability, quantity, and stock.
- Stock is checked and decremented atomically in a Postgres transaction. If two customers race for the last piece, one receives a clear `409` and the bag refreshes.
- Successful orders appear in the studio under **Orders**, with call/WhatsApp shortcuts and status tracking (`new → confirmed → shipped → delivered`, or `cancelled`).
- Cancelling an order returns its stock.
- Complimentary delivery is the default; set `DELIVERY_FEE_CENTS` to charge a flat fee (for example `50000` = Br 500).

---

## Environment variables

All variables live in `server/.env`. See `server/.env.example`.

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | Use `production` on the server |
| `PORT` | `4000` | Node still binds to `127.0.0.1` only |
| `SUPABASE_URL` | — | Supabase project URL; optional in development (local SQLite fallback) |
| `SUPABASE_SERVICE_ROLE_KEY` | — | Server-only key; required with the URL in production |
| `SUPABASE_STORAGE_BUCKET` | `product-images` | Public bucket for product photos |
| `ADMIN_PASSWORD` | dev fallback only | Required in production, 10+ chars (12+ recommended) |
| `JWT_SECRET` | dev fallback only | Required in production, 32+ chars |
| `ADMIN_SESSION_HOURS` | `12` | Studio cookie lifetime |
| `DELIVERY_FEE_CENTS` | `0` | Santim; `0` = complimentary |
| `STORE_PHONE` | `+251-928414394` | Shown in menu and footer |
| `STORE_WHATSAPP` | `251928414394` | Digits only, no `+` |
| `STORE_EMAIL` | `hello@sihamtextiles.com` | Shown in footer |
| `STORE_CITY` | `Addis Ababa` | Shown in footer |
| `TRUST_PROXY` | `0` | Set `1` behind the supplied Nginx config |
| `BACKUP_DIR` | `backups` | Used by `npm run backup` |
| `BACKUP_KEEP_DAYS` | `14` | Older backup folders are pruned |

Update the phone, WhatsApp, email, and city before launch: the placeholders are deliberately generic.

---

## Scripts

From the project root:

```bash
npm run setup     # install server + client dependencies
npm run dev       # run API and Vite together
npm run build     # production build of the storefront
npm run start     # run the production server (expects client/dist + NODE_ENV=production)
npm run preview   # build, then start the production server
npm run migrate-supabase # import local SQLite data and images after schema setup
```

From `server/`:

```bash
npm run dev       # node --watch src/index.js
npm run backup    # backup local SQLite data before migration
```

The old SQLite files under `server/data/` are kept only as the source for the one-time import. The running shop no longer reads or writes that database.

---

## Vercel

The repository deploys as one Vercel project using [Services](https://vercel.com/docs/services):

- `client/` — Vite storefront at `/`
- `server/` — Express API at `/api/*`

The project is linked to this Git repository, so pushing to `main` deploys automatically. Add these variables under **Project → Settings → Environment Variables** (Production):

```dotenv
ADMIN_PASSWORD_HASH   # preferred, or ADMIN_PASSWORD
JWT_SECRET
ADMIN_SESSION_HOURS
DELIVERY_FEE_CENTS
STORE_PHONE
STORE_WHATSAPP
STORE_EMAIL
STORE_CITY
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_STORAGE_BUCKET
```

Without the Supabase values the storefront serves a small read-only seed catalogue and ordering stays disabled. To turn on live products, orders and the studio:

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET` to Vercel.
3. Run `npm run migrate-supabase` locally to copy existing products, orders and photos.
4. Redeploy.

---

## Production

The full runbook is in [`deploy/README.md`](deploy/README.md). It covers:

- Ubuntu 24.04 + Node 24 installation
- rsync deployment that never overwrites live data or secrets
- hardened systemd service (`ProtectSystem=strict`, no capabilities, restricted writable paths)
- Nginx TLS 1.2/1.3, HSTS, security headers, request-size and connection limits
- Let's Encrypt issuance and renewal
- Cloudflare proxy, WAF, rate limits, and origin lockdown
- backups, updates, and a go-live checklist

Quick shape of the production stack:

```
Visitor → Cloudflare (TLS, WAF, DDoS) → Nginx (TLS, limits) → Node 127.0.0.1:4000 → Supabase Postgres + Storage
```

### TLS / SSL

- Nginx terminates TLS with a Let's Encrypt certificate for the apex and `www` names.
- Only TLS 1.2 and 1.3 are enabled, with modern ECDHE cipher suites.
- HTTP redirects to HTTPS; HSTS is sent from both Nginx and Helmet.
- The admin session cookie is `Secure` in production, `HttpOnly`, and `SameSite=Strict`.
- `upgrade-insecure-requests` and a strict CSP are enabled in production.

### DDoS protection

Defence is layered, not a single switch:

1. **Cloudflare** absorbs volumetric attacks, applies WAF/bot rules, rate limits `/api/*` and `/api/admin/login`, and can enable Under Attack Mode.
2. **Nginx** caps connections and request rates per IP and limits request bodies to 6 MB.
3. **Node** limits API, login, order, and upload rates; rejects malformed input with Zod; uses a 64 kB JSON body limit.
4. **The app** uses Postgres transactions for stock checks, a honeypot, an origin guard on cookie-authenticated mutations, and no third-party scripts.
5. **Operations** keeps the OS patched, restricts the origin firewall to Cloudflare, and monitors `/api/health`.

### Backups

```bash
npm --prefix server run backup
```

The legacy `npm run backup` command backs up the local SQLite data before migration. After cutover, use Supabase's database backups and export product images from Storage as part of your backup plan.

---

## Security notes

- The admin password is bcrypt-hashed once at boot; plaintext is never compared or stored in the database.
- The JWT is signed with `JWT_SECRET`, scoped to issuer/audience, and expires after `ADMIN_SESSION_HOURS`.
- Admin responses are `Cache-Control: no-store`; API errors do not leak stack traces.
- Uploads are limited to JPG/PNG/WebP, capped at 5 MB, re-encoded through `sharp`, and stored in Supabase Storage.
- Security headers include CSP, HSTS (production), frame denial, a strict referrer policy, and a restrictive permissions policy.
- The Supabase service role key is used only in the server environment. Row-level security blocks direct anonymous access to order and product tables.
- The systemd unit runs as an unprivileged user with an empty capability set and a read-only filesystem except for legacy migration data and uploads.

If you expose this shop publicly, change every placeholder contact detail, use a unique admin password, enable Cloudflare, and complete the go-live checklist.

---

## Privacy and security

- The privacy policy is published at `/privacy` and linked from the footer and checkout.
- `PRIVACY.md` and `SECURITY.md` record the data practices and controls in the repository.
- Two step studio login is available. Run `npm run totp` to create a secret.
- Store the studio password as a bcrypt hash with `npm run hash-password -- "your password"`.
- Run `npm run security` to check permissions, secrets, lockfiles and dependency advisories.
- Run `npm run backup` before importing the legacy SQLite database.
- `LICENSE` marks the code as proprietary, all rights reserved.

---

## Project structure

```
siham textiles-and-textiles/
├── client/
│   ├── public/                 favicon and robots.txt
│   ├── src/
│   │   ├── App.jsx             storefront composition
│   │   ├── AdminApp.jsx        studio login, products, orders, editor
│   │   ├── Privacy.jsx         public privacy policy page
│   │   ├── CartDrawer.jsx      bag, checkout, confirmation
│   │   ├── ProductModal.jsx    product detail
│   │   ├── SearchPanel.jsx     search overlay
│   │   ├── ShopContext.jsx     data, cart, overlays, toasts
│   │   └── styles/             split CSS by surface
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── index.js            Express app, headers, static, errors
│   │   ├── auth.js             password, JWT cookie, origin guard
│   │   ├── totp.js             two step login codes
│   │   ├── supabase.js         Supabase Postgres and Storage API
│   │   ├── migrate-supabase.js legacy SQLite data importer
│   │   ├── backup.js           legacy SQLite backup
│   │   ├── limiters.js         API/login/order/upload limits
│   │   └── routes/             products, orders, admin
│   ├── data/                   legacy SQLite import source (gitignored)
│   ├── uploads/                legacy images for import (gitignored)
│   └── .env                    local secrets (gitignored)
├── deploy/
│   ├── nginx/                  HTTP bootstrap, HTTPS host, proxy + Cloudflare snippets
│   ├── systemd/siham.service  hardened service unit
│   └── README.md               production runbook
├── scripts/
│   ├── dev.sh                  local API and storefront
│   └── security-check.js       permissions, secrets and dependency check
├── PRIVACY.md
├── supabase/schema.sql         database tables, RLS, and transaction functions
├── SECURITY.md
├── LICENSE
└── README.md
```

---

## Design notes

- Palette: blush/cream surfaces, deep cocoa ink, muted coral accents.
- Typography: the normal Apple system font, used consistently for display, interface and body copy.
- Mobile: two-column product grid, edge-to-edge imagery, full-height menu, bag, and checkout drawers.
- Desktop: three-column collection for a balanced 3 × 2 edit with six pieces, generous margins, and a centred wordmark.
- Motion: soft stagger on cards, slow drawer easing, and full `prefers-reduced-motion` support.
- Accessibility: skip link, focus styles, labelled dialogs, `inert` closed drawers, keyboard escape handling, and semantic buttons.

---

## Still to come

The shop is visually and functionally complete. The only intentional placeholders are:

- real product names
- real product photographs
- final descriptions and fabric notes
- final store phone, WhatsApp number, email, and social links

Everything above can be filled in through `/admin` or `server/.env` without touching the code.
