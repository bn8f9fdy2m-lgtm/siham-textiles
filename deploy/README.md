# Deploying Siham Textiles and Textiles

This guide targets **Ubuntu 24.04**, **Node.js 24**, **Nginx**, **systemd**, **Let's Encrypt**, and **Cloudflare** in front of the origin. Replace `sihamtextiles.com`, `www.sihamtextiles.com`, and `SERVER_IP` with your own values.

The app listens only on `127.0.0.1:4000`. Nginx terminates TLS and is the only public HTTP entry point.

---

## 1. Before you start

1. Point `sihamtextiles.com` and `www.sihamtextiles.com` at the server (an `A` record for IPv4 and `AAAA` for IPv6).
2. During certificate issuance, set the Cloudflare records to **DNS only** (grey cloud). Re-enable the proxy afterwards.
3. Open only SSH, HTTP, and HTTPS in the server firewall.
4. Keep a second terminal open while changing SSH or firewall settings.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx certbot curl rsync ufw
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
```

---

## 2. Install Node.js 24

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node --version   # v24.x
```

Create a dedicated service user and the application directory:

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin siham
sudo mkdir -p /var/www/siham /var/www/certbot /var/backups/siham
sudo chown -R siham:siham /var/www/siham /var/backups/siham
```

---

## 3. Upload the application

From your local machine, in the project root:

```bash
rsync -avz --delete \
  --exclude node_modules \
  --exclude client/dist \
  --exclude server/data \
  --exclude server/uploads \
  --exclude server/.env \
  --exclude backups \
  ./ root@SERVER_IP:/var/www/siham/
```

Then on the server:

```bash
sudo chown -R siham:siham /var/www/siham
```

`server/data`, `server/uploads`, and `server/.env` are intentionally excluded so a redeploy never overwrites live data or secrets.

Create the Supabase project, run `supabase/schema.sql` in its SQL Editor, and add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET=product-images` to the production `server/.env` before first start. The service role key belongs only on the server. Import existing SQLite products, orders, and local photos from a machine that has the source database by running `npm run migrate-supabase` after the schema is installed.

---

## 4. Production environment

```bash
sudo -u siham nano /var/www/siham/server/.env
```

Use values like these: every value must be changed:

```dotenv
NODE_ENV=production
PORT=4000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
SUPABASE_STORAGE_BUCKET=product-images

ADMIN_PASSWORD=use-a-long-unique-password-here
JWT_SECRET=paste-the-output-of-openssl-rand-hex-32
ADMIN_SESSION_HOURS=12

DELIVERY_FEE_CENTS=0
STORE_PHONE=+2519XXXXXXXX
STORE_WHATSAPP=2519XXXXXXXX
STORE_EMAIL=hello@your-domain.com
STORE_CITY=Addis Ababa

# One reverse proxy (Nginx) sits in front of Node.
TRUST_PROXY=1

# Optional backup settings.
BACKUP_DIR=/var/backups/siham
BACKUP_KEEP_DAYS=14
```

Generate the secret and lock the file down:

```bash
openssl rand -hex 32
sudo chmod 600 /var/www/siham/server/.env
sudo chown siham:siham /var/www/siham/server/.env
```

The server refuses to start in production if `ADMIN_PASSWORD` is missing/short or `JWT_SECRET` is shorter than 32 characters.

---

## 5. Install dependencies and build the storefront

```bash
sudo -u siham npm --prefix /var/www/siham/server ci --omit=dev
sudo -u siham npm --prefix /var/www/siham/client ci
sudo -u siham npm --prefix /var/www/siham/client run build
```

The production server serves `client/dist` itself. If the build is missing, it exits with a clear error at startup.

---

## 6. Run the API with systemd

```bash
sudo cp /var/www/siham/deploy/systemd/siham.service /etc/systemd/system/siham.service
sudo systemctl daemon-reload
sudo systemctl enable --now siham
sudo systemctl status siham --no-pager
curl -s http://127.0.0.1:4000/api/health
```

Expected: `{"ok":true,"uptime":...}`.

View logs:

```bash
sudo journalctl -u siham -f
```

---

## 7. Nginx and TLS

Install the shared proxy snippet:

```bash
sudo cp /var/www/siham/deploy/nginx/siham-proxy.conf /etc/nginx/snippets/siham-proxy.conf
```

### 7a. Bootstrap over HTTP

```bash
sudo cp /var/www/siham/deploy/nginx/siham-http.conf /etc/nginx/sites-available/siham.conf
sudo ln -sf /etc/nginx/sites-available/siham.conf /etc/nginx/sites-enabled/siham.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

Confirm `http://sihamtextiles.com` loads before requesting a certificate.

### 7b. Issue the certificate

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d sihamtextiles.com -d www.sihamtextiles.com \
  --email you@your-domain.com --agree-tos --no-eff-email \
  --deploy-hook "systemctl reload nginx"
```

### 7c. Enable the hardened HTTPS config

If Cloudflare will proxy the site, install the real-IP snippet and uncomment its include in the server block:

```bash
sudo cp /var/www/siham/deploy/nginx/cloudflare-real-ip.conf /etc/nginx/snippets/cloudflare-real-ip.conf
sudo cp /var/www/siham/deploy/nginx/siham.conf /etc/nginx/sites-available/siham.conf
sudo nano /etc/nginx/sites-available/siham.conf
# uncomment: include snippets/cloudflare-real-ip.conf;
sudo nginx -t
sudo systemctl reload nginx
```

Without Cloudflare, leave that line commented out.

Verify:

```bash
curl -sI https://sihamtextiles.com | grep -i strict-transport
curl -s https://sihamtextiles.com/api/health
sudo certbot renew --dry-run
```

The final config enables TLS 1.2/1.3, HSTS, strict security headers, request-size limits, per-IP API/login rate limits, and connection limits.

> On Nginx 1.25+, replace `listen 443 ssl http2;` with `listen 443 ssl;` + `http2 on;` to avoid a deprecation warning.

---

## 8. Cloudflare setup

Add the domain to Cloudflare with proxied (`orange cloud`) records. Then:

| Setting | Value |
| --- | --- |
| SSL/TLS mode | **Full (strict)** |
| Edge certificates | Always Use HTTPS, Automatic HTTPS Rewrites |
| Minimum TLS | 1.2 |
| HSTS | On, include subdomains, preload when confident |
| Bot Fight Mode | On |
| WAF managed rules | On (Cloudflare Managed Ruleset + OWASP) |
| Under Attack Mode | Only during an active attack |
| Cache | Bypass `/api/*`, `/admin*`, and checkout responses |

Create Cloudflare **Rate limiting rules** as a first line of defence (available features depend on your Cloudflare plan):

- `/api/admin/login`: 5 requests per minute per IP, block for 10 minutes
- `/api/orders`: 10 requests per minute per IP, managed challenge
- `/api/*`: 120 requests per minute per IP, managed challenge
- `/admin*`: managed challenge outside Ethiopia if staff never travel

The origin also limits requests, so a bypassed edge rule is not the only protection.

### Restrict the origin to Cloudflare (optional, recommended)

After Cloudflare is active, allow ports 80/443 only from Cloudflare ranges and update them periodically:

```bash
for ip in $(curl -s https://www.cloudflare.com/ips-v4) $(curl -s https://www.cloudflare.com/ips-v6); do
  sudo ufw allow from "$ip" to any port 80 proto tcp
  sudo ufw allow from "$ip" to any port 443 proto tcp
done
sudo ufw delete allow 'Nginx Full'
```

Do not do this until the proxy is confirmed working, and keep SSH access open.

---

## 9. DDoS protection in layers

No single setting stops a determined attack. This deployment combines:

1. **Cloudflare edge**: absorbs volumetric L3/L4 floods, filters L7 traffic, WAF, bot management, rate limits, caching, and Under Attack Mode.
2. **Nginx**: connection limits, request-rate zones, body-size limits, timeouts, and no server-version leakage.
3. **Node/Express**: per-IP API (180/min), login (8 per 15 min), order (20/hour), and upload limits; Zod validation; 64 kB JSON body limit; 5 MB upload limit.
4. **Application rules**: prepared SQL statements, stock checks inside a transaction, honeypot field, origin checks on cookie-authenticated mutations, and `SameSite=Strict` + `HttpOnly` cookies.
5. **Operations**: prompt OS updates, least-privilege systemd unit, encrypted TLS, tested backups, and uptime monitoring.

Keep the origin IP private where possible. Cloudflare-only firewall rules are the strongest way to stop direct-to-origin floods.

---

## 10. Backups

The legacy SQLite backup command uses `VACUUM INTO` and copies local uploaded images. Run it before migration:

```bash
sudo -u siham npm --prefix /var/www/siham/server run backup
```

Backups land in `/var/backups/siham/siham-YYYY-MM-DD_HH-MM-SS/` and older sets are pruned after `BACKUP_KEEP_DAYS`.

Schedule it with root's crontab:

```cron
15 2 * * * cd /var/www/siham && sudo -u siham npm --prefix server run backup >> /var/log/siham-backup.log 2>&1
```

Then copy backups off the server:

```bash
rsync -az /var/backups/siham/ backup-host:/srv/backups/siham/
```

After cutover, use Supabase's database backups and export Storage objects as part of the recovery plan. Keep the original SQLite backup until the imported products and orders have been checked in `/admin`.

---

## 11. Deploying updates

```bash
# 1. Back up first
sudo -u siham npm --prefix /var/www/siham/server run backup

# 2. Upload new code (same rsync command as above)

# 3. Install/build
sudo -u siham npm --prefix /var/www/siham/server ci --omit=dev
sudo -u siham npm --prefix /var/www/siham/client ci
sudo -u siham npm --prefix /var/www/siham/client run build

# 4. Restart
sudo systemctl restart siham
curl -s https://sihamtextiles.com/api/health
```

Schema changes are additive (`CREATE TABLE IF NOT EXISTS` / new migrations should be added carefully). Always take a backup before changing the database.

---

## 12. Go-live checklist

- [ ] DNS proxied through Cloudflare, SSL mode **Full (strict)**
- [ ] `https://` loads with a valid certificate; HTTP redirects to HTTPS
- [ ] `ADMIN_PASSWORD` is unique and at least 12 characters
- [ ] `JWT_SECRET` is 64 random hex characters and never committed
- [ ] `NODE_ENV=production` and `TRUST_PROXY=1`
- [ ] `server/.env`, `server/data`, and `server/uploads` are owned by `siham` with tight permissions
- [ ] UFW allows only SSH/80/443 (ideally 80/443 only from Cloudflare)
- [ ] Automatic security updates enabled (`unattended-upgrades`)
- [ ] Cloudflare WAF + rate-limit rules enabled
- [ ] `/admin` sign-in works, wrong passwords are rate-limited, sign-out works
- [ ] A test order appears in the studio and stock decrements
- [ ] Backup command works and a copy exists off the server
- [ ] Uptime monitor points at `/api/health`
- [ ] Product names and photographs replaced before announcing the shop
