import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import {
  ArrowLeftIcon,
  BagIcon,
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
  ShieldIcon,
  TrashIcon,
  TruckIcon,
  WhatsAppIcon,
} from './Icons.jsx'
import { isEthiopianMobile, money, waLink } from './utils.js'

const CITIES = [
  'Addis Ababa',
  'Adama',
  'Bahir Dar',
  'Dire Dawa',
  'Gondar',
  'Hawassa',
  'Jimma',
  'Mekelle',
  'Other',
]

const EMPTY_FORM = {
  customerName: '',
  phone: '',
  fulfillment: 'delivery',
  city: 'Addis Ababa',
  address: '',
  note: '',
  paymentMethod: 'cod',
  website: '',
}

export default function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    cartCount,
    subtotalCents,
    deliveryFeeCents,
    totalCents,
    setQuantity,
    removeFromCart,
    clearCart,
    reload,
    store,
    notify,
    lastAddedId,
  } = useShop()

  const listRef = useRef(null)
  const addedItem = cartItems.find((item) => item.productId === lastAddedId) || null
  const otherItems = addedItem
    ? cartItems.filter((item) => item.productId !== lastAddedId)
    : cartItems

  const [mode, setMode] = useState('bag')
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [success, setSuccess] = useState(null)

  useEffect(() => {
    if (!cartOpen) return undefined
    setMode('bag')
    setForm(EMPTY_FORM)
    setErrors({})
    setOrderError('')
    setSuccess(null)

    const onKey = (event) => {
      if (event.key === 'Escape') setCartOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cartOpen, setCartOpen])

  // A freshly added piece should always be shown from the top of the bag.
  useEffect(() => {
    if (!cartOpen) return
    listRef.current?.scrollTo({ top: 0 })
  }, [cartOpen, lastAddedId])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => {
      if (!previous[field]) return previous
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  const validate = () => {
    const next = {}
    if (form.customerName.trim().length < 2) {
      next.customerName = 'Please enter your full name.'
    }
    if (!isEthiopianMobile(form.phone)) {
      next.phone = 'Enter a valid Ethiopian mobile number (09… or 07…).'
    }
    if (form.fulfillment === 'delivery' && form.city.trim().length < 2) {
      next.city = 'Please choose your city.'
    }
    if (form.fulfillment === 'delivery' && form.address.trim().length < 5) {
      next.address = 'Add a subcity, woreda or landmark so we can find you.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submitOrder = async (event) => {
    event.preventDefault()
    if (!validate() || submitting || cartItems.length === 0) return

    setSubmitting(true)
    setOrderError('')
    try {
      const data = await api.createOrder({
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        fulfillment: form.fulfillment,
        city: form.fulfillment === 'pickup' ? 'Addis Ababa' : form.city.trim(),
        address:
          form.fulfillment === 'pickup'
            ? 'Pickup: Merkato, Military Tera'
            : form.address.trim(),
        note: form.note.trim(),
        paymentMethod: form.paymentMethod,
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        website: form.website,
      })

      setSuccess(data.order)
      clearCart()
      setMode('success')
      notify('Order received: we will call you to confirm.')
      reload()
    } catch (error) {
      setOrderError(error.message || 'The order could not be placed. Please try again.')
      if (error.status === 409) reload()
    } finally {
      setSubmitting(false)
    }
  }

  const close = () => setCartOpen(false)
  const viewedTotal = mode === 'success' && success ? success.totalCents : totalCents
  const checkoutDeliveryCents = form.fulfillment === 'pickup' ? 0 : deliveryFeeCents
  const checkoutTotalCents = subtotalCents + checkoutDeliveryCents

  return (
    <>
      <div
        className={`overlay drawer-overlay${cartOpen ? ' is-visible' : ''}`}
        onClick={close}
        aria-hidden="true"
      />

      <aside
        className={`cart-drawer${cartOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Your shopping bag"
        inert={!cartOpen}
      >
        <div className="drawer-top">
          <div className="drawer-top-left">
            {mode === 'checkout' && (
              <button
                type="button"
                className="icon-btn drawer-back"
                onClick={() => setMode('bag')}
                aria-label="Back to bag"
              >
                <ArrowLeftIcon />
              </button>
            )}
            <span className="eyebrow">
              {mode === 'bag' ? 'Your selection' : mode === 'checkout' ? 'Delivery details' : 'Thank you'}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close bag">
            <CloseIcon />
          </button>
        </div>

        {mode === 'bag' && (
          <>
            <div className="drawer-title-row">
              <h2>Your bag</h2>
              <span className="drawer-count">
                {cartCount} {cartCount === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            {cartItems.length === 0 ? (
              <div className="cart-empty">
                <span className="cart-empty-icon">
                  <BagIcon />
                </span>
                <h3>Your bag is waiting.</h3>
                <p>Discover the new edit and hold a piece early.</p>
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => {
                    close()
                    document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                >
                  Explore the collection
                </button>
                <a
                  className="text-link"
                  href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I would like help choosing a piece.')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon />
                  Ask the house
                </a>
              </div>
            ) : (
              <>
                <div className="cart-list" ref={listRef}>
                  {addedItem && (
                    <section
                      className="cart-just-added"
                      aria-label={`${addedItem.product.name} added to your bag`}
                    >
                      <p className="cart-just-added-kicker">
                        <CheckIcon />
                        Just added
                      </p>

                      <div className="cart-just-added-card">
                        <div className="cart-just-added-media">
                          {addedItem.product.imageUrl ? (
                            <img src={addedItem.product.imageUrl} alt={addedItem.product.name} />
                          ) : (
                            <ProductPlaceholder product={addedItem.product} large />
                          )}
                        </div>

                        <div className="cart-just-added-body">
                          <span className="cart-item-category">{addedItem.product.category}</span>
                          <h3>{addedItem.product.name}</h3>
                          <p className="cart-just-added-price">
                            {money(addedItem.lineTotalCents)}
                            {addedItem.product.compareAtCents > addedItem.product.priceCents && (
                              <s className="was">
                                {money(addedItem.product.compareAtCents * addedItem.quantity)}
                              </s>
                            )}
                            {addedItem.quantity > 1 && (
                              <small>
                                {addedItem.quantity} × {money(addedItem.product.priceCents)}
                              </small>
                            )}
                          </p>

                          <div className="cart-just-added-foot">
                            <div className="qty-stepper qty-small">
                              <button
                                type="button"
                                onClick={() =>
                                  setQuantity(addedItem.productId, addedItem.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                              >
                                <MinusIcon />
                              </button>
                              <span>{addedItem.quantity}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setQuantity(addedItem.productId, addedItem.quantity + 1)
                                }
                                disabled={addedItem.quantity >= addedItem.product.stock}
                                aria-label="Increase quantity"
                              >
                                <PlusIcon />
                              </button>
                            </div>

                            <button
                              type="button"
                              className="cart-just-added-remove"
                              onClick={() => removeFromCart(addedItem.productId)}
                            >
                              <TrashIcon />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {otherItems.length > 0 && (
                    <>
                      {addedItem && <p className="cart-list-label">Also in your bag</p>}
                      {otherItems.map((item) => (
                        <div className="cart-item" key={item.productId}>
                          <div className="cart-thumb">
                            {item.product.imageUrl ? (
                              <img src={item.product.imageUrl} alt="" />
                            ) : (
                              <ProductPlaceholder product={item.product} />
                            )}
                          </div>

                          <div className="cart-item-body">
                            <div className="cart-item-head">
                              <div>
                                <span className="cart-item-category">{item.product.category}</span>
                                <h3>{item.product.name}</h3>
                              </div>
                              <button
                                type="button"
                                className="cart-remove"
                                onClick={() => removeFromCart(item.productId)}
                                aria-label={`Remove ${item.product.name} from bag`}
                              >
                                <TrashIcon />
                              </button>
                            </div>

                            <div className="cart-item-foot">
                              <div className="qty-stepper qty-small">
                                <button
                                  type="button"
                                  onClick={() => setQuantity(item.productId, item.quantity - 1)}
                                  aria-label="Decrease quantity"
                                >
                                  <MinusIcon />
                                </button>
                                <span>{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => setQuantity(item.productId, item.quantity + 1)}
                                  disabled={item.quantity >= item.product.stock}
                                  aria-label="Increase quantity"
                                >
                                  <PlusIcon />
                                </button>
                              </div>
                              <span className="cart-line-price">{money(item.lineTotalCents)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="cart-summary">
                  <div className="summary-row">
                    <span>Subtotal</span>
                    <strong>{money(subtotalCents)}</strong>
                  </div>
                  <div className="summary-row">
                    <span>
                      <TruckIcon />
                      Delivery
                    </span>
                    <strong>{deliveryFeeCents === 0 ? 'Complimentary' : money(deliveryFeeCents)}</strong>
                  </div>
                  <div className="summary-total">
                    <span>Total</span>
                    <strong>{money(totalCents)}</strong>
                  </div>
                  <p className="summary-note">
                    <ShieldIcon />
                    Payment is confirmed with you by phone. Cash on delivery or Telebirr.
                  </p>
                </div>

                <div className="drawer-actions">
                  <button
                    type="button"
                    className="button button-dark button-full"
                    onClick={() => setMode('checkout')}
                  >
                    Continue to checkout
                  </button>
                  <a
                    className="drawer-help"
                    href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I need help with my order.')}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <WhatsAppIcon />
                    Need help? Chat with us
                  </a>
                </div>
              </>
            )}
          </>
        )}

        {mode === 'checkout' && (
          <form className="checkout-form" onSubmit={submitOrder} noValidate>
            <div className="drawer-title-row">
              <h2>Checkout</h2>
              <span className="drawer-count">
                {cartCount} {cartCount === 1 ? 'piece' : 'pieces'}, {money(totalCents)}
              </span>
            </div>

            <p className="checkout-intro">
              We will call you to confirm your order and delivery before anything is sent.
            </p>
            <p className="checkout-privacy">
              We use your name, phone and delivery or pickup details only to arrange this order.{' '}
              <a href="/privacy" target="_blank" rel="noreferrer">
                Privacy policy
              </a>
            </p>

            <fieldset className="payment-fieldset fulfillment-fieldset">
              <legend>How would you like to receive your order?</legend>
              <label className={`payment-option${form.fulfillment === 'delivery' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={form.fulfillment === 'delivery'}
                  onChange={() => updateField('fulfillment', 'delivery')}
                />
                <span className="payment-icon"><TruckIcon /></span>
                <span>
                  <strong>Delivery</strong>
                  <small>Have your order brought to your address.</small>
                </span>
                <span className="payment-check" aria-hidden="true"><CheckIcon /></span>
              </label>
              <label className={`payment-option${form.fulfillment === 'pickup' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={form.fulfillment === 'pickup'}
                  onChange={() => updateField('fulfillment', 'pickup')}
                />
                <span className="payment-icon"><BagIcon /></span>
                <span>
                  <strong>Pick up</strong>
                  <small>Merkato, Military Tera. No delivery fee.</small>
                </span>
                <span className="payment-check" aria-hidden="true"><CheckIcon /></span>
              </label>
            </fieldset>

            {orderError && (
              <div className="form-alert" role="alert">
                {orderError}
              </div>
            )}

            <label className={`field${errors.customerName ? ' has-error' : ''}`}>
              <span>Full name</span>
              <input
                type="text"
                autoComplete="name"
                value={form.customerName}
                onChange={(event) => updateField('customerName', event.target.value)}
                placeholder="Your full name"
              />
              {errors.customerName && <em>{errors.customerName}</em>}
            </label>

            <label className={`field${errors.phone ? ' has-error' : ''}`}>
              <span>Mobile number</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value)}
                placeholder="09 12 34 56 78"
              />
              {errors.phone && <em>{errors.phone}</em>}
            </label>

            {form.fulfillment === 'delivery' ? (
              <>
                <label className={`field${errors.city ? ' has-error' : ''}`}>
                  <span>City</span>
                  <select
                    value={form.city}
                    onChange={(event) => updateField('city', event.target.value)}
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.city && <em>{errors.city}</em>}
                </label>

                <label className={`field${errors.address ? ' has-error' : ''}`}>
                  <span>Delivery address</span>
                  <textarea
                    rows="3"
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(event) => updateField('address', event.target.value)}
                    placeholder="Subcity, woreda, street or a nearby landmark"
                  />
                  {errors.address && <em>{errors.address}</em>}
                </label>
              </>
            ) : (
              <div className="pickup-location">
                <span>Pickup location</span>
                <strong>Merkato, Military Tera</strong>
                <small>We’ll contact you to confirm when your order is ready.</small>
              </div>
            )}

            <label className="field">
              <span>
                Order note <small>optional</small>
              </span>
              <textarea
                rows="2"
                value={form.note}
                onChange={(event) => updateField('note', event.target.value)}
                placeholder="A colour preference, gift note, or preferred delivery time"
                maxLength={500}
              />
            </label>

            <fieldset className="payment-fieldset">
              <legend>Payment</legend>
              <label className={`payment-option${form.paymentMethod === 'cod' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={form.paymentMethod === 'cod'}
                  onChange={() => updateField('paymentMethod', 'cod')}
                />
                <span className="payment-icon">Br</span>
                <span>
                  <strong>Cash on delivery</strong>
                  <small>{form.fulfillment === 'pickup' ? 'Pay when you collect your dirac.' : 'Pay when your dirac arrives.'}</small>
                </span>
                <span className="payment-check" aria-hidden="true">
                  <CheckIcon />
                </span>
              </label>

              <label className={`payment-option${form.paymentMethod === 'telebirr' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="telebirr"
                  checked={form.paymentMethod === 'telebirr'}
                  onChange={() => updateField('paymentMethod', 'telebirr')}
                />
                <span className="payment-icon payment-icon-phone">
                  <PhoneIcon />
                </span>
                <span>
                  <strong>Telebirr</strong>
                  <small>We will send payment details after confirming.</small>
                </span>
                <span className="payment-check" aria-hidden="true">
                  <CheckIcon />
                </span>
              </label>
            </fieldset>

            <div className="hp-field" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(event) => updateField('website', event.target.value)}
                />
              </label>
            </div>

            <div className="checkout-total">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{money(subtotalCents)}</span>
              </div>
              <div className="summary-row">
                <span>{form.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}</span>
                <span>
                  {form.fulfillment === 'pickup'
                    ? 'Merkato, Military Tera · Free'
                    : deliveryFeeCents === 0
                      ? 'Complimentary'
                      : money(deliveryFeeCents)}
                </span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <strong>{money(checkoutTotalCents)}</strong>
              </div>
            </div>

            <button
              type="submit"
              className="button button-dark button-full"
              disabled={submitting || cartItems.length === 0}
            >
              {submitting ? 'Placing your order…' : `Place order, ${money(checkoutTotalCents)}`}
            </button>

            <p className="checkout-terms">
              By placing this order you agree to be contacted on the number above.
            </p>
          </form>
        )}

        {mode === 'success' && success && (
          <div className="order-success">
            <span className="success-icon">
              <CheckIcon />
            </span>
            <span className="eyebrow">Order {success.orderNumber}</span>
            <h2>Your order is with the house.</h2>
            <p>
              Thank you, {success.customerName.split(' ')[0]}. We will call you on{' '}
              <strong>{success.phone}</strong> to confirm your order.
            </p>

            <div className="success-card">
              <div className="summary-row">
                <span>Items</span>
                <span>
                  {success.items.reduce((sum, item) => sum + item.quantity, 0)}{' '}
                  {success.items.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
              <div className="summary-row">
                <span>Payment</span>
                <span>{success.paymentMethod === 'cod' ? 'Cash on delivery' : 'Telebirr'}</span>
              </div>
              <div className="summary-row">
                <span>{success.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}</span>
                <span>{success.fulfillment === 'pickup' ? success.address : success.city}</span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <strong>{money(viewedTotal)}</strong>
              </div>
            </div>

            <div className="success-actions">
              <a
                className="button button-dark button-full"
                href={waLink(
                  store.whatsapp,
                  `Hello Siham Textiles and Textiles, I placed order ${success.orderNumber}. I would like to confirm it.`,
                )}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon />
                Confirm on WhatsApp
              </a>
              <button type="button" className="button button-outline button-full" onClick={close}>
                Continue shopping
              </button>
              <a
                className="button button-light button-full"
                href={`/track?order=${encodeURIComponent(success.orderNumber)}`}
              >
                Track this order
              </a>
            </div>

            <p className="success-foot">
              Save your order number <strong>{success.orderNumber}</strong> to track your
              order, or quote it when we call.
            </p>
          </div>
        )}
      </aside>
    </>
  )
}
