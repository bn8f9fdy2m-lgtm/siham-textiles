import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import {
  safeReadCart,
  safeReadWishlist,
  safeWriteCart,
  safeWriteWishlist,
} from './utils.js'

const ShopContext = createContext(null)

const DEFAULT_CONFIG = {
  store: {
    name: 'Siham Textiles and Textiles',
    phone: '+251-928414394',
    whatsapp: '251928414394',
    email: 'hello@sihamtextiles.com',
    city: 'Addis Ababa',
  },
  currency: 'ETB',
  deliveryFeeCents: 0,
}

export function ShopProvider({ children }) {
  const [products, setProducts] = useState([])
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [cart, setCart] = useState(safeReadCart)
  const [wishlist, setWishlist] = useState(safeReadWishlist)
  const [cartOpen, setCartOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeProduct, setActiveProduct] = useState(null)
  const [lastAddedId, setLastAddedId] = useState(null)
  const [toast, setToast] = useState(null)

  const toastId = useRef(0)

  const notify = useCallback((message, type = 'success') => {
    toastId.current += 1
    setToast({ id: toastId.current, message, type })
  }, [])

  const loadProducts = useCallback(async (signal, showLoading = true) => {
    if (showLoading) setLoading(true)
    setError('')
    try {
      const data = await api.getProducts(signal)
      setProducts(data.products || [])
    } catch (err) {
      if (err.name === 'AbortError') return
      setError(err.message || 'The collection could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadProducts(controller.signal)
    const refreshTimer = window.setInterval(() => {
      loadProducts(controller.signal, false)
    }, 15000)
    api
      .getConfig()
      .then((data) => {
        if (!data) return
        setConfig({
          ...DEFAULT_CONFIG,
          ...data,
          store: { ...DEFAULT_CONFIG.store, ...(data.store || {}) },
        })
      })
      .catch(() => {})
    return () => {
      window.clearInterval(refreshTimer)
      controller.abort()
    }
  }, [loadProducts])

  // Keep the bag in sync with live stock whenever the catalogue refreshes.
  useEffect(() => {
    if (!products.length) return
    setCart((previous) => {
      let changed = false
      const next = []
      for (const item of previous) {
        const product = products.find((entry) => entry.id === item.productId)
        if (!product || product.soldOut || product.stock < 1) {
          changed = true
          continue
        }
        const quantity = Math.min(item.quantity, product.stock)
        if (quantity !== item.quantity) changed = true
        next.push({ productId: item.productId, quantity })
      }
      return changed ? next : previous
    })
  }, [products])

  useEffect(() => {
    safeWriteCart(cart)
  }, [cart])

  useEffect(() => {
    safeWriteWishlist(wishlist)
  }, [wishlist])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const overlayOpen = cartOpen || wishlistOpen || menuOpen || searchOpen || Boolean(activeProduct)
  useEffect(() => {
    document.body.classList.toggle('no-scroll', overlayOpen)
    return () => document.body.classList.remove('no-scroll')
  }, [overlayOpen])

  const closePanels = useCallback(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setWishlistOpen(false)
    setActiveProduct(null)
  }, [])

  const openCart = useCallback(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setWishlistOpen(false)
    setActiveProduct(null)
    setLastAddedId(null)
    setCartOpen(true)
  }, [])

  const openWishlist = useCallback(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setCartOpen(false)
    setActiveProduct(null)
    setWishlistOpen(true)
  }, [])

  const openMenu = useCallback(() => {
    setCartOpen(false)
    setWishlistOpen(false)
    setSearchOpen(false)
    setActiveProduct(null)
    setMenuOpen(true)
  }, [])

  const openSearch = useCallback(() => {
    setMenuOpen(false)
    setCartOpen(false)
    setWishlistOpen(false)
    setActiveProduct(null)
    setSearchOpen(true)
  }, [])

  const openProduct = useCallback((product) => {
    setMenuOpen(false)
    setSearchOpen(false)
    setCartOpen(false)
    setWishlistOpen(false)
    setActiveProduct(product)
  }, [])

  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!product || product.soldOut || product.stock < 1) {
        notify('This piece is currently sold out.', 'error')
        return false
      }

      const existing = cart.find((item) => item.productId === product.id)
      const currentQuantity = existing?.quantity || 0
      const nextQuantity = Math.min(currentQuantity + quantity, product.stock)

      if (nextQuantity === currentQuantity) {
        notify('You already have the last available piece in your bag.', 'info')
        return false
      }

      setCart((previous) => {
        const found = previous.find((item) => item.productId === product.id)
        if (!found) return [...previous, { productId: product.id, quantity: nextQuantity }]
        return previous.map((item) =>
          item.productId === product.id ? { ...item, quantity: nextQuantity } : item,
        )
      })

      // Show the added piece large inside the bag, and take the shopper straight there.
      setMenuOpen(false)
      setSearchOpen(false)
      setWishlistOpen(false)
      setActiveProduct(null)
      setLastAddedId(product.id)
      setCartOpen(true)
      return true
    },
    [cart, notify],
  )

  const setQuantity = useCallback(
    (productId, quantity) => {
      if (quantity < 1) {
        setCart((previous) => previous.filter((item) => item.productId !== productId))
        return
      }
      const product = products.find((entry) => entry.id === productId)
      const nextQuantity = Math.min(quantity, Math.max(product?.stock || 1, 1))
      setCart((previous) =>
        previous.map((item) =>
          item.productId === productId ? { ...item, quantity: nextQuantity } : item,
        ),
      )
    },
    [products],
  )

  const removeFromCart = useCallback((productId) => {
    setCart((previous) => previous.filter((item) => item.productId !== productId))
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const toggleWishlist = useCallback(
    (product) => {
      if (!product) return
      setWishlist((previous) => {
        const exists = previous.includes(product.id)
        notify(
          exists
            ? `${product.name} removed from your liked pieces.`
            : `${product.name} saved to your liked pieces.`,
          exists ? 'info' : 'success',
        )
        return exists
          ? previous.filter((id) => id !== product.id)
          : [...previous, product.id].slice(-60)
      })
    },
    [notify],
  )

  const isWishlisted = useCallback(
    (productId) => wishlist.includes(productId),
    [wishlist],
  )

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((entry) => entry.id === item.productId)
          if (!product) return null
          return {
            ...item,
            product,
            lineTotalCents: product.priceCents * item.quantity,
          }
        })
        .filter(Boolean),
    [cart, products],
  )

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  )

  const wishlistItems = useMemo(
    () => wishlist.map((id) => products.find((product) => product.id === id)).filter(Boolean),
    [wishlist, products],
  )
  const wishlistCount = wishlistItems.length
  const subtotalCents = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.lineTotalCents, 0),
    [cartItems],
  )
  const deliveryFeeCents = config.deliveryFeeCents || 0
  const totalCents = subtotalCents + deliveryFeeCents

  const value = {
    products,
    config,
    store: config.store,
    loading,
    error,
    reload: () => loadProducts(),
    cart,
    cartItems,
    cartCount,
    subtotalCents,
    deliveryFeeCents,
    totalCents,
    addToCart,
    setQuantity,
    removeFromCart,
    clearCart,
    wishlist,
    wishlistItems,
    wishlistCount,
    toggleWishlist,
    isWishlisted,
    wishlistOpen,
    setWishlistOpen,
    openWishlist,
    cartOpen,
    setCartOpen,
    openCart,
    menuOpen,
    setMenuOpen,
    openMenu,
    searchOpen,
    setSearchOpen,
    openSearch,
    activeProduct,
    openProduct,
    setActiveProduct,
    lastAddedId,
    closePanels,
    toast,
    notify,
  }

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const context = useContext(ShopContext)
  if (!context) throw new Error('useShop must be used inside a ShopProvider')
  return context
}
