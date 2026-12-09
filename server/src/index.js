import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import multer from 'multer'
import { z } from 'zod'
import { config } from './config.js'
import { supabase } from './supabase.js'
import { ApiError } from './lib.js'
import { apiLimiter, loginLimiter, orderLimiter, trackLimiter } from './limiters.js'
import { productsRouter } from './routes/products.js'
import { ordersRouter } from './routes/orders.js'
import { adminRouter } from './routes/admin.js'

const SERVERLESS = Boolean(process.env.VERCEL || process.env.VERCEL_ENV)

if (config.IS_PROD && !SERVERLESS && !fs.existsSync(path.join(config.CLIENT_DIST, 'index.html'))) {
  console.error(
    `[startup] Client build not found at ${config.CLIENT_DIST}. Run "npm run build" before starting in production.`,
  )
  process.exit(1)
}

// Supabase image URLs are allowed through the CSP when a project is attached.
const supabaseOrigin = (() => {
  try {
    return config.SUPABASE_URL ? new URL(config.SUPABASE_URL).origin : null
  } catch {
    return null
  }
})()

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', config.TRUST_PROXY)

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' },
    hsts: config.IS_PROD
      ? { maxAge: 60 * 60 * 24 * 365, includeSubDomains: true, preload: true }
      : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', ...(supabaseOrigin ? [supabaseOrigin] : [])],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        frameSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: config.IS_PROD ? [] : null,
      },
    },
  }),
)

app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  next()
})

app.use(['/admin', '/api/admin'], (req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  next()
})

app.use(compression({ threshold: 1024 }))
app.use(cookieParser())
app.use(express.json({ limit: '64kb' }))

app.use((req, res, next) => {
  const start = process.hrtime.bigint()
  res.on('finish', () => {
    if (req.path === '/api/health') return
    const ms = Number(process.hrtime.bigint() - start) / 1e6
    const url = req.originalUrl.split('?')[0]
    console.log(`${req.method} ${url} ${res.statusCode} ${ms.toFixed(0)}ms ${req.ip}`)
  })
  next()
})

app.get('/api/health', async (req, res, next) => {
  try { await supabase.health() } catch (error) { return next(error) }
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, uptime: Math.round(process.uptime()) })
})

app.get('/api/config', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300')
  res.json({
    store: {
      name: 'Siham Textiles and Textiles',
      phone: config.STORE_PHONE,
      whatsapp: config.STORE_WHATSAPP,
      email: config.STORE_EMAIL,
      city: config.STORE_CITY,
    },
    currency: 'ETB',
    deliveryFeeCents: config.DELIVERY_FEE_CENTS,
  })
})

app.use('/api', apiLimiter)
app.use('/api/orders/track', trackLimiter)
app.use('/api/orders', orderLimiter)
app.use('/api/admin/login', loginLimiter)

app.use('/api/products', productsRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/admin', adminRouter)

app.use('/api', (req, res) => {
  res.status(404).json({ error: { message: 'Not found.' } })
})
if (config.SUPABASE_LOCAL) {
  app.use(
    '/uploads',
    express.static(config.UPLOAD_DIR, {
      index: false,
      dotfiles: 'deny',
      setHeaders(res) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      },
    }),
  )
} else {
  app.use('/uploads', (req, res) => res.status(404).end())
}

if (config.IS_PROD && !SERVERLESS) {
  app.use(
    express.static(config.CLIENT_DIST, {
      index: false,
      dotfiles: 'deny',
      setHeaders(res, filePath) {
        if (/\/(assets|fonts)\//.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        } else if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache')
        }
      },
    }),
  )

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
    res.set('Cache-Control', 'no-cache')
    res.sendFile(path.join(config.CLIENT_DIST, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send(
      'Siham Textiles and Textiles API is running.\n\nStorefront: http://localhost:5173\nStudio:     http://localhost:5173/admin\n',
    )
  })
}

app.use((req, res) => {
  res.status(404).json({ error: { message: 'Not found.' } })
})

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)

  if (err instanceof z.ZodError) {
    const issue = err.issues[0]
    return res.status(400).json({
      error: {
        message: issue?.message || 'Please check the details and try again.',
        field: issue?.path?.join('.') || undefined,
      },
    })
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'The image must be smaller than 5 MB.'
        : 'The upload could not be completed.'
    return res.status(400).json({ error: { message } })
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { message: err.message, details: err.details },
    })
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'That request is too large.' } })
  }

  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: { message: 'Invalid request body.' } })
  }

  console.error('[error]', err)
  return res.status(500).json({
    error: { message: 'Something went wrong. Please try again.' },
  })
})

// Vercel imports the app as a serverless handler; a traditional host runs the
// listener below.
export { app }
export default app

if (!SERVERLESS) {
  const server = app.listen(config.PORT, '127.0.0.1', () => {
    console.log(`\n  Siham Textiles and Textiles API · ${config.NODE_ENV}`)
    console.log(`  Listening on http://127.0.0.1:${config.PORT}`)
    if (!config.IS_PROD) {
      console.log('  Storefront  http://localhost:5173')
      console.log('  Studio      http://localhost:5173/admin\n')
    }
  })

  server.keepAliveTimeout = 65_000
  server.headersTimeout = 66_000
  server.requestTimeout = 60_000

  let shuttingDown = false
  function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`\n[shutdown] ${signal} received, closing cleanly…`)
    server.closeIdleConnections?.()
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(1), 10_000).unref()
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}
