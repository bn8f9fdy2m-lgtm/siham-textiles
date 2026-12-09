import { useEffect } from 'react'
import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { BagIcon, CloseIcon, HeartIcon, TrashIcon, WhatsAppIcon } from './Icons.jsx'
import { money, waLink } from './utils.js'

export default function WishlistDrawer() {
  const {
    wishlistOpen,
    setWishlistOpen,
    wishlistItems,
    wishlistCount,
    toggleWishlist,
    openProduct,
    addToCart,
    store,
  } = useShop()

  useEffect(() => {
    if (!wishlistOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setWishlistOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [wishlistOpen, setWishlistOpen])

  const close = () => setWishlistOpen(false)

  const explore = () => {
    close()
    window.setTimeout(() => {
      document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
  }

  const handleAdd = (product) => {
    addToCart(product)
  }

  return (
    <>
      <div
        className={`overlay drawer-overlay${wishlistOpen ? ' is-visible' : ''}`}
        onClick={close}
        aria-hidden="true"
      />

      <aside
        className={`cart-drawer wish-drawer${wishlistOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Liked pieces"
        inert={!wishlistOpen}
      >
        <div className="drawer-top">
          <span className="eyebrow">Kept for later</span>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close liked pieces">
            <CloseIcon />
          </button>
        </div>

        <div className="drawer-title-row">
          <h2>Liked pieces</h2>
          <span className="drawer-count">
            {wishlistCount} {wishlistCount === 1 ? 'piece' : 'pieces'}
          </span>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="cart-empty">
            <span className="cart-empty-icon">
              <HeartIcon />
            </span>
            <h3>Nothing liked yet.</h3>
            <p>Tap the heart on a piece and it will wait for you here.</p>
            <button type="button" className="button button-dark" onClick={explore}>
              Explore new arrivals
            </button>
            <a
              className="text-link"
              href={waLink(
                store.whatsapp,
                'Hello Siham Textiles and Textiles, I would like help choosing a piece.',
              )}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon />
              Ask the house
            </a>
          </div>
        ) : (
          <>
            <div className="cart-list wish-list">
              {wishlistItems.map((product) => (
                <div className="cart-item" key={product.id}>
                  <button
                    type="button"
                    className="cart-thumb wish-thumb"
                    onClick={() => openProduct(product)}
                    aria-label={`View ${product.name}`}
                  >
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" />
                    ) : (
                      <ProductPlaceholder product={product} />
                    )}
                  </button>

                  <div className="cart-item-body">
                    <div className="cart-item-head">
                      <div>
                        <span className="cart-item-category">{product.category}</span>
                        <h3>{product.name}</h3>
                      </div>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => toggleWishlist(product)}
                        aria-label={`Remove ${product.name} from liked pieces`}
                      >
                        <TrashIcon />
                      </button>
                    </div>

                    <div className="cart-item-foot">
                      <button
                        type="button"
                        className="button button-outline button-small wish-add"
                        onClick={() => handleAdd(product)}
                        disabled={product.soldOut}
                      >
                        <BagIcon />
                        {product.soldOut ? 'Sold out' : 'Add to bag'}
                      </button>
                      <span className="cart-line-price">{money(product.priceCents)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="wish-foot">
              <p>Liked pieces are saved on this device.</p>
              <button type="button" className="button button-dark button-full" onClick={explore}>
                Continue shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
