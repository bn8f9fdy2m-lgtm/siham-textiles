import { useEffect, useState } from 'react'
import { api } from './api.js'
import { CheckIcon, PackageIcon, PhoneIcon, WhatsAppIcon } from './Icons.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { formatDate, formatDateTime, money, phoneHref, waLink } from './utils.js'

const FALLBACK_STORE = {
  email: 'hello@sihamtextiles.com',
  phone: '+251-928414394',
  whatsapp: '251928414394',
}

const STEPS = [
  { id: 'new', label: 'Order received', note: 'The house has your request and will call you.' },
  { id: 'confirmed', label: 'Confirmed', note: 'Fabric, fit and delivery have been agreed.' },
  { id: 'shipped', label: 'On the way', note: 'Your piece has left the house.' },
  { id: 'delivered', label: 'Delivered', note: 'Your piece is with you. Enjoy it.' },
]

const STATUS_LABELS = {
  new: 'Received',
  confirmed: 'Confirmed',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const PAYMENT_LABELS = {
  cod: 'Cash on delivery',
  telebirr: 'Telebirr',
}

export default function Track() {
  const params = new URLSearchParams(window.location.search)
  const [store, setStore] = useState(FALLBACK_STORE)
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '')
  const [phone, setPhone] = useState('')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.title = 'Track your order | Siham Textiles.'
    let active = true
    fetch('/api/config')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data?.store) setStore({ ...FALLBACK_STORE, ...data.store })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const data = await api.trackOrder(orderNumber, phone)
      setOrder(data.order)
    } catch (lookupError) {
      setOrder(null)
      setError(lookupError.message || 'We could not look up that order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setOrder(null)
    setError('')
  }

  const stepIndex = order ? STEPS.findIndex((step) => step.id === order.status) : -1
  const cancelled = order?.status === 'cancelled'

  return (
    <div className="legal-page track-page">
      <header className="legal-top">
        <a className="wordmark" href="/" aria-label="Siham Textiles and Textiles home">
          <span className="wordmark-name">Siham</span>
          <span className="wordmark-k">
            Textiles<span className="wordmark-dot">.</span>
          </span>
        </a>
        <div className="track-top-actions">
          <ThemeToggle />
          <a className="legal-back" href="/">
            Back to the store
          </a>
        </div>
      </header>
      <main className="track-main">
        <div className="track-intro">
          <span className="eyebrow">Order tracking</span>
          <h1>Follow your piece.</h1>
          <p>
            Enter the order number from your confirmation and the phone number you used.
            We will show you where the house is with your order.
          </p>
        </div>

        <div className="track-layout">
          <form className="track-form" onSubmit={submit}>
            <div className="track-form-head">
              <span className="track-form-icon">
                <PackageIcon />
              </span>
              <div>
                <h2>Find your order</h2>
                <p>Both details are needed to keep your order private.</p>
              </div>
            </div>

            <label className="field">
              <span>Order number</span>
              <input
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder="SD-2612-1A2B3C4D"
                autoComplete="off"
                spellCheck="false"
                required
              />
            </label>

            <label className="field">
              <span>Phone number</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="09 28 41 43 94"
                inputMode="tel"
                autoComplete="tel"
                required
              />
            </label>

            {error && (
              <p className="track-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="button button-dark button-full" disabled={loading}>
              {loading ? 'Looking up your order…' : 'Track my order'}
            </button>

            <p className="track-help">
              Cannot find it?{' '}
              <a
                href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I need help tracking my order.')}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon />
                Message the house
              </a>{' '}
              or call <a href={phoneHref(store.phone)}>{store.phone}</a>.
            </p>
          </form>

          {order ? (
            <section className="track-result" aria-live="polite">
              <div className="track-result-head">
                <div>
                  <span className="eyebrow">Order {order.orderNumber}</span>
                  <h2>{cancelled ? 'This order was cancelled.' : 'Here is where things stand.'}</h2>
                  <p>
                    Placed {formatDate(order.createdAt)}. Last update{' '}
                    {formatDateTime(order.updatedAt)}.
                  </p>
                </div>
                <span className={`track-status${cancelled ? ' is-cancelled' : ''}`}>
                  {STATUS_LABELS[order.status] || order.status}
                </span>
              </div>

              {cancelled ? (
                <p className="track-cancelled">
                  If you did not expect this, message the house and we will help you
                  choose something else or place a new order.
                </p>
              ) : (
                <ol className="track-steps">
                  {STEPS.map((step, index) => {
                    const done =
                      index < stepIndex ||
                      (order.status === 'delivered' && index === stepIndex)
                    const state = done
                      ? 'is-done'
                      : index === stepIndex
                        ? 'is-current'
                        : ''
                    return (
                      <li key={step.id} className={state}>
                        <span className="track-step-dot">
                          {done ? <CheckIcon /> : String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="track-step-copy">
                          <strong>{step.label}</strong>
                          <span>{step.note}</span>
                        </span>
                      </li>
                    )
                  })}
                </ol>
              )}

              <div className="track-summary">
                <h3>Your pieces</h3>
                <ul>
                  {order.items.map((item, index) => (
                    <li key={`${item.name}-${index}`}>
                      <span>
                        {item.name}
                        <small>Quantity {item.quantity}</small>
                      </span>
                      <strong>{money(item.lineTotalCents)}</strong>
                    </li>
                  ))}
                </ul>
                <div className="track-total">
                  <span>Total</span>
                  <strong>{money(order.totalCents)}</strong>
                </div>
                <div className="track-meta">
                  <span>{order.fulfillment === 'pickup' ? order.address : order.city}</span>
                  <span>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</span>
                </div>
              </div>

              <div className="track-actions">
                <a
                  className="button button-outline button-full"
                  href={waLink(
                    store.whatsapp,
                    `Hello Siham Textiles and Textiles, I would like an update on order ${order.orderNumber}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon />
                  Ask for an update
                </a>
                <button type="button" className="track-reset" onClick={reset}>
                  Check another order
                </button>
              </div>
            </section>
          ) : (
            <aside className="track-aside">
              <span className="eyebrow">How it works</span>
              <h2>From the house to your door.</h2>
              <ol className="track-steps is-preview">
                {STEPS.map((step, index) => (
                  <li key={step.id}>
                    <span className="track-step-dot">{String(index + 1).padStart(2, '0')}</span>
                    <span className="track-step-copy">
                      <strong>{step.label}</strong>
                      <span>{step.note}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="track-aside-foot">
                <PhoneIcon />
                We call every customer before delivery, so keep your phone close.
              </p>
            </aside>
          )}
        </div>
      </main>

      <footer className="legal-foot">
        <span>Copyright 2026 Siham Textiles and Textiles. All rights reserved.</span>
        <a href="/privacy">Privacy</a>
      </footer>
    </div>
  )
}
