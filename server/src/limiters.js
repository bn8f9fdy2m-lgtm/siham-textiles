import rateLimit from 'express-rate-limit'

function handler(message) {
  return (req, res) => {
    res.status(429).json({ error: { message } })
  }
}

const shared = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
}

/** Broad protection for every API call. */
export const apiLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 1000,
  limit: 180,
  handler: handler('Too many requests. Please slow down and try again shortly.'),
})

/** Password guessing protection: 8 attempts per 15 minutes per IP. */
export const loginLimiter = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  handler: handler('Too many sign-in attempts. Please wait 15 minutes and try again.'),
})

/** Order spam protection: 20 orders per hour per IP. */
export const orderLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  skip: (req) => req.path === '/track',
  handler: handler('Too many order attempts. Please contact us on WhatsApp if you need help.'),
})

/** Order tracking protection: 40 lookups per 10 minutes per IP. */
export const trackLimiter = rateLimit({
  ...shared,
  windowMs: 10 * 60 * 1000,
  limit: 40,
  handler: handler('Too many tracking attempts. Please wait a few minutes and try again.'),
})

/** Upload protection for the studio. */
export const uploadLimiter = rateLimit({
  ...shared,
  windowMs: 60 * 60 * 1000,
  limit: 80,
  handler: handler('Upload limit reached. Please try again later.'),
})
