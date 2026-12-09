import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import {
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  HangerIcon,
  LogOutIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
  WhatsAppIcon,
} from './Icons.jsx'
import { formatDateTime, money, waLink } from './utils.js'
import ThemeToggle from './ThemeToggle.jsx'

const STATUS_LABELS = {
  new: 'New',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const STATUS_ORDER = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled']

const BLANK_PRODUCT = {
  name: '',
  category: 'New Arrival',
  description: '',
  price: '',
  compareAt: '',
  stock: '1',
  soldOut: false,
  active: true,
  sortOrder: '0',
  imageUrl: null,
}

export default function AdminApp() {
  const [checking, setChecking] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [totpRequired, setTotpRequired] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState('products')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')

  const [productSearch, setProductSearch] = useState('')
  const [orderFilter, setOrderFilter] = useState('all')
  const [editor, setEditor] = useState(null)
  const [editorForm, setEditorForm] = useState(BLANK_PRODUCT)
  const [editorError, setEditorError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [updatingOrder, setUpdatingOrder] = useState(null)
  const [notice, setNotice] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let active = true
    api.admin
      .loginConfig()
      .then((data) => {
        if (active) setTotpRequired(Boolean(data?.totpRequired))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    api.admin
      .me()
      .then(() => {
        if (active) setAuthed(true)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 3800)
    return () => window.clearTimeout(timer)
  }, [notice])

  const refreshAll = async () => {
    setLoadingData(true)
    setDataError('')
    try {
      const [productData, orderData, statsData] = await Promise.all([
        api.admin.products(),
        api.admin.orders(),
        api.admin.stats(),
      ])
      setProducts(productData.products || [])
      setOrders(orderData.orders || [])
      setStats(statsData.stats || null)
    } catch (error) {
      if (error.status === 401) {
        setAuthed(false)
        setNotice({ type: 'error', message: 'Your session expired. Please sign in again.' })
      } else {
        setDataError(error.message || 'The studio could not be loaded.')
      }
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (authed) refreshAll()
  }, [authed])

  const login = async (event) => {
    event.preventDefault()
    if (loggingIn) return
    setLoggingIn(true)
    setLoginError('')
    try {
      await api.admin.login(password, totpRequired ? code : undefined)
      setPassword('')
      setCode('')
      setAuthed(true)
    } catch (error) {
      setLoginError(error.message || 'Sign in failed.')
    } finally {
      setLoggingIn(false)
    }
  }

  const logout = async () => {
    try {
      await api.admin.logout()
    } catch {
      // Clear the local session even if the request failed.
    }
    setAuthed(false)
    setProducts([])
    setOrders([])
    setStats(null)
  }

  const openEditor = (product = null) => {
    setEditorError('')
    if (product) {
      setEditor(product)
      setEditorForm({
        name: product.name,
        category: product.category,
        description: product.description,
        price: String(product.priceCents / 100),
        compareAt: product.compareAtCents ? String(product.compareAtCents / 100) : '',
        stock: String(product.stock),
        soldOut: product.soldOut,
        active: product.active,
        sortOrder: String(product.sortOrder),
        imageUrl: product.imageUrl,
      })
    } else {
      setEditor({ id: null })
      setEditorForm(BLANK_PRODUCT)
    }
  }

  const closeEditor = () => {
    if (saving || uploading) return
    setEditor(null)
    setEditorError('')
  }

  useEffect(() => {
    if (!editor) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') closeEditor()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const uploadImage = async (file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setEditorError('The image must be smaller than 5 MB.')
      return
    }
    setUploading(true)
    setEditorError('')
    try {
      const data = await api.admin.uploadImage(file)
      setEditorForm((previous) => ({ ...previous, imageUrl: data.url }))
      setNotice({ type: 'success', message: 'Photograph uploaded.' })
    } catch (error) {
      setEditorError(error.message || 'The image could not be uploaded.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    if (saving || uploading) return

    const priceCents = Math.round(Number(editorForm.price) * 100)
    const compareAtValue = editorForm.compareAt === '' ? null : Math.round(Number(editorForm.compareAt) * 100)
    const stock = Number(editorForm.stock)
    const sortOrder = Number(editorForm.sortOrder)

    if (!editorForm.name.trim()) return setEditorError('Give the piece a name.')
    if (!Number.isFinite(priceCents) || priceCents < 100) {
      return setEditorError('Enter a price of at least Br 1.')
    }
    if (compareAtValue !== null && (!Number.isFinite(compareAtValue) || compareAtValue <= priceCents)) {
      return setEditorError('The compare at price must be higher than the selling price.')
    }
    if (!Number.isInteger(stock) || stock < 0) {
      return setEditorError('Stock must be a whole number of 0 or more.')
    }

    const payload = {
      name: editorForm.name.trim(),
      category: editorForm.category.trim() || 'New Arrival',
      description: editorForm.description.trim(),
      priceCents,
      compareAtCents: compareAtValue,
      stock,
      soldOut: editorForm.soldOut,
      active: editorForm.active,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
      imageUrl: editorForm.imageUrl || null,
    }

    setSaving(true)
    setEditorError('')
    try {
      if (editor.id) {
        await api.admin.updateProduct(editor.id, payload)
        setNotice({ type: 'success', message: 'Piece updated.' })
      } else {
        await api.admin.createProduct(payload)
        setNotice({ type: 'success', message: 'Piece added to the collection.' })
      }
      setEditor(null)
      await refreshAll()
    } catch (error) {
      setEditorError(error.message || 'The piece could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const archiveProduct = async (product) => {
    if (!window.confirm(`Hide “${product.name}” from the storefront?`)) return
    try {
      await api.admin.archiveProduct(product.id)
      setNotice({ type: 'success', message: 'Piece hidden from the storefront.' })
      await refreshAll()
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Could not archive the piece.' })
    }
  }

  const changeOrderStatus = async (order, status) => {
    setUpdatingOrder(order.id)
    try {
      const data = await api.admin.updateOrder(order.id, status)
      setOrders((previous) =>
        previous.map((entry) => (entry.id === order.id ? data.order : entry)),
      )
      const statsData = await api.admin.stats()
      setStats(statsData.stats || null)
      await api.admin.products().then((data) => setProducts(data.products || []))
      setNotice({ type: 'success', message: `${order.orderNumber} marked ${STATUS_LABELS[status].toLowerCase()}.` })
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Could not update the order.' })
    } finally {
      setUpdatingOrder(null)
    }
  }

  const filteredProducts = useMemo(() => {
    const needle = productSearch.trim().toLowerCase()
    if (!needle) return products
    return products.filter((product) =>
      `${product.name} ${product.category}`.toLowerCase().includes(needle),
    )
  }, [products, productSearch])

  const orderCounts = useMemo(() => {
    const counts = { all: orders.length }
    for (const status of STATUS_ORDER) counts[status] = 0
    for (const order of orders) counts[order.status] += 1
    return counts
  }, [orders])

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders
    return orders.filter((order) => order.status === orderFilter)
  }, [orders, orderFilter])

  if (checking) {
    return (
      <div className="studio-loader">
        <span className="spinner" />
        <p>Opening the studio…</p>
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="login-page">
        <div className="login-shell">
          <aside className="login-aside" aria-hidden="true">
            <span className="login-aside-brand">Siham Textiles and Textiles</span>
            <div className="login-aside-body">
              <p className="login-aside-kicker">Studio</p>
              <h2>Pieces, orders and photographs, in one quiet place.</h2>
            </div>
            <div className="login-aside-foot">
              <span>Private access</span>
            </div>
          </aside>

          <div className="login-card">
            <ThemeToggle className="login-theme" />
            <a className="wordmark login-wordmark" href="/">
              <span className="wordmark-name">Siham</span>
              <span className="wordmark-k">
                Textiles<span className="wordmark-dot">.</span>
              </span>
            </a>
            <span className="eyebrow">Studio access</span>
            <h1>Sign in</h1>
            <p>Manage pieces, photographs and orders.</p>

          <form onSubmit={login}>
            <label className="field">
              <span>Password</span>
              <div className="password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Your studio password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </label>

            {totpRequired && (
              <label className="field">
                <span>Authentication code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="6 digit code"
                  maxLength={6}
                />
              </label>
            )}

            {loginError && (
              <div className="form-alert" role="alert">
                {loginError}
              </div>
            )}

            <button type="submit" className="button button-dark button-full" disabled={loggingIn}>
              {loggingIn ? 'Signing in…' : 'Enter the studio'}
            </button>
          </form>

          <p className="login-foot">
            Authorised staff only. Sessions expire after 12 hours.
            {totpRequired ? ' Two-step verification is on.' : ''}
          </p>
            <a className="login-back" href="/">
              ← Back to the storefront
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="studio">
      <header className="studio-topbar">
        <div className="studio-topbar-left">
          <a className="wordmark wordmark-studio" href="/" aria-label="Siham Textiles and Textiles storefront">
            <span className="wordmark-name">Siham</span>
            <span className="wordmark-k">
              Textiles<span className="wordmark-dot">.</span>
            </span>
          </a>
          <span className="studio-pill">Studio</span>
        </div>
        <div className="studio-topbar-right">
          <ThemeToggle className="studio-theme" />
          <a className="studio-shop-link" href="/">
            View shop
          </a>
          <button type="button" className="studio-logout" onClick={logout}>
            <LogOutIcon />
            Sign out
          </button>
        </div>
      </header>

      <main className="studio-main">
        <div className="studio-heading">
          <div>
            <span className="eyebrow">The house desk</span>
            <h1>Good to see you.</h1>
            <p>Add photographs and names, manage stock, and follow every order.</p>
          </div>
          <button type="button" className="button button-outline" onClick={refreshAll} disabled={loadingData}>
            {loadingData ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {dataError && (
          <div className="form-alert studio-alert" role="alert">
            {dataError}
            <button type="button" onClick={refreshAll}>
              Try again
            </button>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Live pieces</span>
            <strong>{stats?.products ?? '-'}</strong>
            <small>{stats?.lowStock ? `${stats.lowStock} running low` : 'Catalogue healthy'}</small>
          </div>
          <div className="stat-card">
            <span className="stat-label">New orders</span>
            <strong>{stats?.newOrders ?? '-'}</strong>
            <small>
              {stats?.orders ?? '-'} {stats?.orders === 1 ? 'order' : 'orders'} in total
            </small>
          </div>
          <div className="stat-card stat-card-wide">
            <span className="stat-label">Order value</span>
            <strong>{stats ? money(stats.revenueCents) : '-'}</strong>
            <small>Excluding cancelled orders</small>
          </div>
        </div>

        <div className="studio-tabs" role="tablist" aria-label="Studio sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'products'}
            className={tab === 'products' ? 'is-active' : ''}
            onClick={() => setTab('products')}
          >
            Pieces <span>{products.filter((product) => product.active).length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'orders'}
            className={tab === 'orders' ? 'is-active' : ''}
            onClick={() => setTab('orders')}
          >
            Orders <span>{orders.length}</span>
          </button>
        </div>

        {tab === 'products' && (
          <section className="studio-section" aria-label="Products">
            <div className="studio-toolbar">
              <input
                type="search"
                className="studio-search"
                placeholder="Search pieces by name or category…"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                aria-label="Search pieces"
              />
              <button type="button" className="button button-dark" onClick={() => openEditor()}>
                <PlusIcon />
                Add a piece
              </button>
            </div>

            {loadingData && products.length === 0 ? (
              <div className="studio-loading">
                <span className="spinner" />
                Loading pieces…
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="studio-empty">
                <HangerIcon />
                <h3>No pieces here yet.</h3>
                <p>Add your first dirac, then upload its photograph.</p>
                <button type="button" className="button button-dark" onClick={() => openEditor()}>
                  Add a piece
                </button>
              </div>
            ) : (
              <div className="product-table" role="table" aria-label="Pieces">
                <div className="product-table-head" role="row">
                  <span role="columnheader">Piece</span>
                  <span role="columnheader">Price</span>
                  <span role="columnheader">Stock</span>
                  <span role="columnheader">Visibility</span>
                  <span role="columnheader">Actions</span>
                </div>
                {filteredProducts.map((product) => (
                  <div className="product-row" role="row" key={product.id}>
                    <div className="product-cell-piece" role="cell">
                      <span className={`admin-thumb admin-tone-${(product.id - 1) % 6}`}>
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" />
                        ) : (
                          <span>{product.name.charAt(0).toUpperCase()}</span>
                        )}
                      </span>
                      <span className="product-cell-copy">
                        <strong>{product.name}</strong>
                        <small>
                          {product.category}
                          {product.soldOut ? ', Sold out' : ''}
                        </small>
                      </span>
                    </div>
                    <span className="product-cell-price" role="cell">
                      {money(product.priceCents)}
                      {product.compareAtCents > product.priceCents && (
                        <small>{money(product.compareAtCents)}</small>
                      )}
                    </span>
                    <span className="product-cell-stock" role="cell">
                      <span className={product.stock <= 2 ? 'stock-low' : ''}>{product.stock}</span>
                    </span>
                    <span className="product-cell-visibility" role="cell">
                      <span className={`visibility-pill${product.active ? ' is-live' : ''}`}>
                        {product.active ? 'Live' : 'Hidden'}
                      </span>
                    </span>
                    <span className="product-cell-actions" role="cell">
                      <button
                        type="button"
                        className="row-action"
                        onClick={() => openEditor(product)}
                      >
                        <PencilIcon />
                        Edit
                      </button>
                      {product.active && (
                        <button
                          type="button"
                          className="row-action row-action-danger"
                          onClick={() => archiveProduct(product)}
                        >
                          <TrashIcon />
                          Hide
                        </button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section className="studio-section" aria-label="Orders">
            <div className="studio-toolbar order-toolbar">
              <div className="order-filters">
                {['all', ...STATUS_ORDER].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`filter-chip${orderFilter === status ? ' is-active' : ''}`}
                    onClick={() => setOrderFilter(status)}
                  >
                    {status === 'all' ? 'All' : STATUS_LABELS[status]}
                    <span>{orderCounts[status] ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>

            {loadingData && orders.length === 0 ? (
              <div className="studio-loading">
                <span className="spinner" />
                Loading orders…
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="studio-empty">
                <span className="empty-bag">✦</span>
                <h3>No orders in this view.</h3>
                <p>When a customer places an order it will appear here.</p>
              </div>
            ) : (
              <div className="orders-list">
                {filteredOrders.map((order) => (
                  <details className="order-card" key={order.id}>
                    <summary>
                      <span className="order-number">{order.orderNumber}</span>
                      <span className="order-customer">
                        <strong>{order.customerName}</strong>
                        <small>{order.phone}</small>
                      </span>
                      <span className="order-date">{formatDateTime(order.createdAt)}</span>
                      <span className={`status-pill status-${order.status}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                      <span className="order-total">{money(order.totalCents)}</span>
                      <ChevronDownIcon className="order-chevron" />
                    </summary>

                    <div className="order-body">
                      <div className="order-items">
                        <span className="order-body-label">Pieces</span>
                        {order.items.map((item) => (
                          <div className="order-item" key={item.id}>
                            <span>
                              {item.name} <small>× {item.quantity}</small>
                            </span>
                            <span>{money(item.lineTotalCents)}</span>
                          </div>
                        ))}
                        <div className="order-item order-item-total">
                          <span>Delivery</span>
                          <span>{order.deliveryCents === 0 ? 'Complimentary' : money(order.deliveryCents)}</span>
                        </div>
                        <div className="order-item order-item-total">
                          <span>Total</span>
                          <strong>{money(order.totalCents)}</strong>
                        </div>
                      </div>

                      <div className="order-meta">
                        <div>
                          <span className="order-body-label">
                            {order.address?.startsWith('Pickup:') ? 'Pickup at' : 'Deliver to'}
                          </span>
                          <p>
                            {order.address}
                            <br />
                            {order.city}
                          </p>
                        </div>
                        <div>
                          <span className="order-body-label">Payment</span>
                          <p>{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Telebirr'}</p>
                        </div>
                        {order.note && (
                          <div>
                            <span className="order-body-label">Note</span>
                            <p>{order.note}</p>
                          </div>
                        )}
                        <div className="order-contact-actions">
                          <a className="button button-outline button-small" href={`tel:${order.phone}`}>
                            Call customer
                          </a>
                          <a
                            className="button button-outline button-small"
                            href={waLink(
                              order.phone.replace('+', ''),
                              `Hello ${order.customerName}, this is Siham Textiles and Textiles about order ${order.orderNumber}.`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <WhatsAppIcon />
                            WhatsApp
                          </a>
                        </div>
                      </div>

                      <div className="order-status-control">
                        <span className="order-body-label">Update status</span>
                        <select
                          value={order.status}
                          onChange={(event) => changeOrderStatus(order, event.target.value)}
                          disabled={updatingOrder === order.id}
                        >
                          {STATUS_ORDER.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                        {updatingOrder === order.id && <span className="saving-note">Saving…</span>}
                        {order.status === 'cancelled' && (
                          <span className="saving-note">Cancelled orders return stock.</span>
                        )}
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {editor && (
        <div className="overlay modal-overlay is-visible" onClick={closeEditor}>
          <div
            className="editor-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="editor-head">
              <div>
                <span className="eyebrow">{editor.id ? 'Edit piece' : 'New piece'}</span>
                <h2 id="editor-title">{editor.id ? editorForm.name || 'Untitled piece' : 'Add a piece'}</h2>
              </div>
              <button type="button" className="icon-btn" onClick={closeEditor} aria-label="Close editor">
                <CloseIcon />
              </button>
            </div>

            <form className="editor-form" onSubmit={saveProduct}>
              <div className="editor-grid">
                <div className="editor-main">
                  <label className="field">
                    <span>Piece name</span>
                    <input
                      type="text"
                      value={editorForm.name}
                      onChange={(event) =>
                        setEditorForm((previous) => ({ ...previous, name: event.target.value }))
                      }
                      placeholder="e.g. Maqbal set"
                      maxLength={120}
                    />
                  </label>

                  <div className="field-row">
                    <label className="field">
                      <span>Category</span>
                      <input
                        type="text"
                        value={editorForm.category}
                        onChange={(event) =>
                          setEditorForm((previous) => ({ ...previous, category: event.target.value }))
                        }
                        placeholder="New Arrival"
                        maxLength={60}
                      />
                    </label>
                    <label className="field">
                      <span>Sort order</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={editorForm.sortOrder}
                        onChange={(event) =>
                          setEditorForm((previous) => ({ ...previous, sortOrder: event.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div className="field-row">
                    <label className="field">
                      <span>Price (Birr)</span>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        inputMode="decimal"
                        value={editorForm.price}
                        onChange={(event) =>
                          setEditorForm((previous) => ({ ...previous, price: event.target.value }))
                        }
                        placeholder="9000"
                      />
                    </label>
                    <label className="field">
                      <span>
                        Compare at <small>optional</small>
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        inputMode="decimal"
                        value={editorForm.compareAt}
                        onChange={(event) =>
                          setEditorForm((previous) => ({ ...previous, compareAt: event.target.value }))
                        }
                        placeholder="10000"
                      />
                    </label>
                  </div>

                  <label className="field">
                    <span>Description</span>
                    <textarea
                      rows="5"
                      value={editorForm.description}
                      onChange={(event) =>
                        setEditorForm((previous) => ({ ...previous, description: event.target.value }))
                      }
                      placeholder="Fabric, fit, finishing and anything a customer should know."
                      maxLength={2000}
                    />
                  </label>

                  <div className="field-row">
                    <label className="field">
                      <span>Stock</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={editorForm.stock}
                        onChange={(event) =>
                          setEditorForm((previous) => ({ ...previous, stock: event.target.value }))
                        }
                      />
                    </label>
                    <div className="toggle-group">
                      <label className="toggle">
                        <input
                          type="checkbox"
                          checked={editorForm.soldOut}
                          onChange={(event) =>
                            setEditorForm((previous) => ({ ...previous, soldOut: event.target.checked }))
                          }
                        />
                        <span className="toggle-track" />
                        <span>Mark sold out</span>
                      </label>
                      <label className="toggle">
                        <input
                          type="checkbox"
                          checked={editorForm.active}
                          onChange={(event) =>
                            setEditorForm((previous) => ({ ...previous, active: event.target.checked }))
                          }
                        />
                        <span className="toggle-track" />
                        <span>Visible in shop</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="editor-side">
                  <span className="field-label">Photograph</span>
                  <button
                    type="button"
                    className={`upload-zone${editorForm.imageUrl ? ' has-image' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    {editorForm.imageUrl ? (
                      <img src={editorForm.imageUrl} alt="Product preview" />
                    ) : (
                      <>
                        <span className="upload-icon">
                          <UploadIcon />
                        </span>
                        <strong>{uploading ? 'Uploading…' : 'Upload a photo'}</strong>
                        <small>JPG, PNG or WebP, up to 5 MB</small>
                      </>
                    )}
                    {uploading && (
                      <span className="upload-progress">
                        <span className="spinner" />
                      </span>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(event) => uploadImage(event.target.files?.[0])}
                  />
                  {editorForm.imageUrl && (
                    <div className="upload-actions">
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Replace photo
                      </button>
                      <button
                        type="button"
                        className="text-link text-link-danger"
                        onClick={() =>
                          setEditorForm((previous) => ({ ...previous, imageUrl: null }))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <p className="upload-note">
                    Images are resized and converted to WebP automatically. Use a
                    clear photograph on a plain background for the best result.
                  </p>
                </div>
              </div>

              {editorError && (
                <div className="form-alert" role="alert">
                  {editorError}
                </div>
              )}

              <div className="editor-actions">
                <button type="button" className="button button-outline" onClick={closeEditor}>
                  Cancel
                </button>
                <button type="submit" className="button button-dark" disabled={saving || uploading}>
                  {saving ? 'Saving…' : editor.id ? 'Save changes' : 'Add piece'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notice && (
        <div className={`toast toast-${notice.type || 'success'}`} role="status" aria-live="polite">
          <span className="toast-icon">
            {notice.type === 'error' ? '!' : <CheckIcon />}
          </span>
          <span>{notice.message}</span>
        </div>
      )}
    </div>
  )
}
