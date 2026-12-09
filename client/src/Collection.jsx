import { useShop } from './ShopContext.jsx'
import ProductCard from './ProductCard.jsx'

function ProductSkeletons({ count = 4 }) {
  return (
    <div className="product-grid is-loading" aria-busy="true" aria-label="Loading collection">
      {Array.from({ length: count }).map((_, index) => (
        <div className="product-skeleton" key={index}>
          <div className="skeleton-media shimmer" />
          <div className="skeleton-body">
            <span className="skeleton-line shimmer short" />
            <span className="skeleton-line shimmer" />
            <span className="skeleton-line shimmer tiny" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Collection({ filter, setFilter }) {
  const { products, loading, error, reload } = useShop()
  const visible = filter === 'new'
    ? products.filter((product) => product.category.toLowerCase() === 'new arrival')
    : products
  const heading = filter === 'new' ? 'New Arrival' : 'All pieces'

  if (!loading && error && products.length === 0) {
    return (
      <section id="new-arrivals" className="product-section">
        <div className="container">
          <div className="state-card">
            <h3>The collection is resting.</h3>
            <p>{error}</p>
            <button type="button" className="button button-dark" onClick={reload}>
              Try again
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <section id="new-arrivals" className="product-section">
        <div className="container">
          <div className="section-head first">
            <div className="section-head-copy">
              <h2>{heading}</h2>
              <p className="collection-note">
                Small batches, cut and finished in the house. New pieces are
                added as they are completed.
              </p>
            </div>
            <div className="section-head-meta">
              <span className="collection-count">
                {loading ? 'Loading pieces…' : `${visible.length} ${visible.length === 1 ? 'piece' : 'pieces'}`}
              </span>
              {filter === 'new' && (
                <button type="button" className="see-all" onClick={() => setFilter('all')}>
                  View all pieces
                </button>
              )}
            </div>
          </div>

          {loading && <ProductSkeletons />}

          {!loading && visible.length === 0 && (
            <div className="state-card">
              <h3>Nothing in this edit yet.</h3>
              <p>There are no pieces here yet. View all pieces or check back soon.</p>
              <button type="button" className="button button-outline" onClick={() => setFilter('all')}>
                View all pieces
              </button>
            </div>
          )}

          {!loading && visible.length > 0 && (
            <div className="product-grid">
              {visible.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

    </>
  )
}
