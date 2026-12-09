# Security and privacy notes

This document records the security and privacy controls in Siham Textiles and Textiles, and the items that do not apply to this shop.

## Run the checks

```bash
npm run security
```

This checks file permissions, secret handling, lockfiles, the production build, and known hardcoded secret values. It also runs `npm audit` for both packages.

## What is in place

### Accounts and sign in

- One studio account. There is no public admin sign up and no customer account system.
- Passwords are checked with bcrypt. A wrong password is rejected.
- Sign in is limited to 8 attempts per 15 minutes per IP, with a generic error message.
- Sessions use an HttpOnly, SameSite=Strict cookie with a signed JWT.
- Cookie authenticated changes also check the request origin.
- Two step login is available with a TOTP authenticator app. Run `npm run totp` to create a secret, add it to `server/.env`, and restart.
- The studio path sends `X-Robots-Tag: noindex, nofollow` and `robots.txt` disallows `/admin` and `/api/`.

### Secrets

- `server/.env` is gitignored and set to mode `600`.
- The server refuses to start without `JWT_SECRET` of at least 32 characters.
- The server refuses to start without `ADMIN_PASSWORD_HASH` or a strong `ADMIN_PASSWORD`.
- `ADMIN_PASSWORD_HASH` is preferred, so the plaintext password does not need to live in `.env`. Create one with `npm run hash-password -- "your password"`.
- There are no hardcoded production secrets or development fallback passwords in the source.

### Database

- SQLite lives in `server/data` with directory mode `700` and database files at `600`.
- WAL and shared memory files are also restricted to `600`.
- The database is never served by Express or Nginx.
- `secure_delete` is enabled, and all queries use prepared statements.
- Backups are written with mode `600` and pruned after `BACKUP_KEEP_DAYS`.

### Orders and customer data

- Orders are created only through validated JSON with a 64 kB body limit.
- The server calculates every price, line total and order total from the database. Client supplied prices are ignored.
- Stock is checked and decremented inside a transaction.
- The order form has a hidden honeypot field and a 20 orders per hour per IP limit.
- Only an authenticated staff session can list or change orders. There is no public order lookup.
- Customer data is not sold or shared with advertisers.

### Uploads

- Only JPG, PNG and WebP files up to 5 MB are accepted.
- Images must be at least 300 by 300 pixels.
- Every upload is decoded and re encoded to WebP with `sharp`, which strips metadata.
- File names are random UUIDs. The original file name is never used.
- Replaced images are deleted from disk.
- `npm run cleanup-uploads` deletes image files that are no longer referenced by any product.
- Uploaded files are served with `X-Content-Type-Options: nosniff`, a sandbox Content Security Policy, and `Cross-Origin-Resource-Policy: same-origin`.
- The uploads directory is mode `750` and is not listable.

### Web and API

- Helmet sets CSP, HSTS in production, frame denial, referrer policy and other headers.
- `X-Powered-By` is disabled.
- JSON errors return short, generic messages. Stack traces are logged on the server, not sent to the browser.
- Zod validates request bodies. Unknown product fields are rejected.
- The API is rate limited overall, and login, orders and uploads have their own limits.
- The production server serves the current `client/dist` build. `index.html` is `no-cache`, while hashed assets are immutable.

### Backups and updates

- `npm run backup` creates a consistent SQLite copy and copies uploads.
- `deploy/README.md` includes a cron example, off server copy step, retention, and a restore test.
- Dependency lockfiles are committed. `npm run audit` checks for known vulnerabilities.
- Run updates at least monthly, and sooner for critical advisories.

## Items that do not apply

- **Free trial or subscription:** there is no recurring billing, trial, or plan to cancel. Orders are one time.
- **Customer accounts:** there are no customer logins, so customers cannot see each other's data.
- **AI chatbot or AI processing:** there is no AI or automated decision making in this codebase.
- **Online card payments:** payment is cash on delivery or Telebirr, confirmed by phone. Card numbers are never collected.
- **Public storage bucket:** uploads are stored on the server's local disk, not in a public bucket.

## Operator checklist

- [ ] Copy `server/.env.example` to `server/.env` and replace every value.
- [ ] Set a long, unique studio password, preferably as `ADMIN_PASSWORD_HASH`.
- [ ] Set a random `JWT_SECRET` of at least 32 characters.
- [ ] Enable two step login with `npm run totp`.
- [ ] Serve the site over HTTPS.
- [ ] Keep `server/.env`, `server/data` and `server/uploads` out of version control.
- [ ] Run `npm run security` before deploying.
- [ ] Schedule `npm run backup` and copy backups off the server.
- [ ] Run `npm run audit` monthly and update dependencies.
- [ ] Remove test orders and test images before going live.
- [ ] Publish the privacy policy at `/privacy` and keep the contact details current.

## Reporting a problem

Contact the atelier at the email in `server/.env`. Do not open a public issue for a live vulnerability.

## Limits

Order names, phone numbers and addresses are stored in the local SQLite database. They are protected by file permissions, HTTPS in transit, and access control, but they are not encrypted at the field level. If you need encryption at rest, use an encrypted disk or volume for `server/data` and `backups`.
