import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { HeartIcon } from './Icons.jsx'
import { discountPercent, money } from './utils.js'
import useReveal from './useReveal.js'

export default function ProductCard({ product, index = 0 }) {
  const { openProduct, addToCart, toggleWishlist, isWishlisted } = useShop()
  const save = discountPercent(product.priceCents, product.compareAtCents)
  const liked = isWishlisted(product.id)
  const revealRef = useReveal({ delay: Math.min(index, 3) * 70 })

  return (
    <article
      ref={revealRef}
      className={`card reveal${product.soldOut ? ' is-sold-out' : ''}`}
    >
      <div className="ph">
        <button
          type="button"
          className="ph-open"
          onClick={() => openProduct(product)}
          aria-label={`View ${product.name}`}
        >
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} loading="lazy" decoding="async" />
          ) : (
            <ProductPlaceholder product={product} index={index} />
          )}
        </button>

        <button
          type="button"
          className={`wish${liked ? ' is-liked' : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-pressed={liked}
          aria-label={liked ? `Remove ${product.name} from liked pieces` : `Save ${product.name} to liked pieces`}
        >
          <HeartIcon />
        </button>

        {product.soldOut ? (
          <span className="badge badge-light">Sold out</span>
        ) : save > 0 ? (
          <span className="badge">−{save}%</span>
        ) : product.category.toLowerCase() === 'limited' ? (
          <span className="badge badge-light">Limited</span>
        ) : null}
      </div>

      {product.category.toLowerCase() !== 'new arrival' && (
        <p className="brand">{product.category}</p>
      )}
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
      <div className="card-act">
        <button
          type="button"
          className="btn btn-line"
          onClick={() => addToCart(product)}
          disabled={product.soldOut}
        >
          {product.soldOut ? 'Sold out' : 'Add to bag'}
        </button>
      </div>
    </article>
  )
}
