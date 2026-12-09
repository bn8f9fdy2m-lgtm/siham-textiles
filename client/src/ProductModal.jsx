import { useEffect, useRef, useState } from 'react'
import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { CloseIcon, MinusIcon, PlusIcon, WhatsAppIcon } from './Icons.jsx'
import { discountPercent, money, waLink } from './utils.js'

export default function ProductModal() {
  const {
    activeProduct: product,
    setActiveProduct,
    addToCart,
    store,
  } = useShop()
  const [quantity, setQuantity] = useState(1)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!product) return undefined
    setQuantity(1)
    closeRef.current?.focus()

    const onKey = (event) => {
      if (event.key === 'Escape') setActiveProduct(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, setActiveProduct])

  if (!product) return null

  const save = discountPercent(product.priceCents, product.compareAtCents)

  const handleAdd = () => {
    addToCart(product, quantity)
  }

  return (
    <div className="overlay modal-overlay is-visible" onClick={() => setActiveProduct(null)}>
      <div
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="icon-btn modal-close"
          onClick={() => setActiveProduct(null)}
          aria-label="Close product"
          ref={closeRef}
        >
          <CloseIcon />
        </button>

        <div className="modal-media">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} />
          ) : (
            <ProductPlaceholder product={product} large />
          )}
          <div className="modal-frost" aria-hidden="true" />
          <span className="product-badges">
            {product.soldOut ? (
              <span className="badge badge-dark">Sold out</span>
            ) : (
              save > 0 && (
                <span className="badge badge-sale">Save {save}%</span>
              )
            )}
          </span>
        </div>

        <div className="modal-detail">
          <span className="eyebrow">{product.category}</span>
          <h2 id="product-modal-title">{product.name}</h2>

          <div className="modal-price">
            {product.compareAtCents > product.priceCents && (
              <span className="price-compare">{money(product.compareAtCents)}</span>
            )}
            <span className="price-current">{money(product.priceCents)}</span>
            {save > 0 && <span className="modal-save">Save {save}%</span>}
          </div>

          {product.soldOut ? (
            <div className="modal-soldout">
              <p>
                This piece has found its home. Message us and we will let you know
                when something similar arrives.
              </p>
            </div>
          ) : (
            <>
              <div className="modal-buy">
                <div className="qty-stepper" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <MinusIcon />
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((value) => Math.min(product.stock, value + 1))
                    }
                    disabled={quantity >= product.stock}
                    aria-label="Increase quantity"
                  >
                    <PlusIcon />
                  </button>
                </div>

                <button type="button" className="button button-dark modal-add" onClick={handleAdd}>
                  Add to bag, {money(product.priceCents * quantity)}
                </button>
              </div>

              {product.stock <= 3 && (
                <p className="modal-stock">Only {product.stock} left in the house.</p>
              )}
            </>
          )}

          <a
            className="modal-whatsapp"
            href={waLink(
              store.whatsapp,
              product.soldOut
                ? `Hello Siham Textiles and Textiles, I am interested in ${product.name}. Is it available again?`
                : `Hello Siham Textiles and Textiles, I would like help with ${product.name}.`,
            )}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon />
            Ask about this piece
          </a>
        </div>
      </div>
    </div>
  )
}
