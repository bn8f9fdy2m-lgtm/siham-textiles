import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { discountPercent, money } from './utils.js'
import useReveal from './useReveal.js'

export default function FeatureProduct({ product, index = 0 }) {
  const { openProduct, addToCart } = useShop()
  const revealRef = useReveal()
  if (!product) return null

  const save = discountPercent(product.priceCents, product.compareAtCents)

  return (
    <article ref={revealRef} className="feature reveal reveal-feature">
      <button
        type="button"
        className="feature-media ph"
        onClick={() => openProduct(product)}
        aria-label={`View ${product.name}`}
      >
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="eager" decoding="async" />
        ) : (
          <ProductPlaceholder product={product} index={index} large />
        )}
        {product.soldOut ? (
          <span className="badge badge-light">Sold out</span>
        ) : save > 0 ? (
          <span className="badge">−{save}%</span>
        ) : null}
      </button>

      <div className="feature-info">
        <h3 className="name">
          <button type="button" onClick={() => openProduct(product)}>
            {product.name}
          </button>
        </h3>
        <p className="price-row">
          <span className="price">
            {money(product.priceCents)}
            {product.compareAtCents > product.priceCents && (
              <s className="was">{money(product.compareAtCents)}</s>
            )}
          </span>
        </p>
        <button
          type="button"
          className="btn btn-solid"
          onClick={() => addToCart(product)}
          disabled={product.soldOut}
        >
          {product.soldOut ? 'Sold out' : 'Add to bag'}
        </button>
      </div>
    </article>
  )
}
