import { useMemo, useState } from 'react'
import { useShop } from './ShopContext.jsx'
import ProductCard from './ProductCard.jsx'
import FeatureProduct from './FeatureProduct.jsx'
import { DamaskPattern, EmbroideryMotif } from './Motif.jsx'
import { ArrowRightIcon } from './Icons.jsx'
import { waLink } from './utils.js'
import Reveal from './Reveal.jsx'

const TONES = [0, 2, 3]

function CategoryVisual({ tone, className = '' }) {
  return (
    <span className={`cat-visual tone-${tone}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <DamaskPattern className="cat-damask" />
      <EmbroideryMotif className="cat-motif" />
    </span>
  )
}

function scrollToAllPieces() {
  window.setTimeout(() => {
    document.getElementById('all-pieces')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 60)
}

export default function Home() {
  const { products, loading, error, reload, store } = useShop()
  const [filter, setFilter] = useState('all')
  const [activeCategory, setActiveCategory] = useState(0)

  const categories = useMemo(() => {
    const all = products
    return [
      {
        key: 'all',
        label: 'All pieces',
        blurb: 'The complete house collection',
        tone: TONES[1],
        count: all.length,
        match: () => true,
      },
      {
        key: 'new arrival',
        label: 'New Arrival',
        blurb: 'The latest pieces from the house',
        tone: TONES[0],
        count: all.filter((product) => product.category.toLowerCase() === 'new arrival').length,
        match: (product) => product.category.toLowerCase() === 'new arrival',
      },
      {
        key: 'limited',
        label: 'Limited edition',
        blurb: 'Small runs, finished entirely by hand',
        tone: TONES[2],
        count: all.filter((product) => product.category.toLowerCase() === 'limited').length,
        match: (product) => product.category.toLowerCase() === 'limited',
      },
    ]
  }, [products])

  const active = categories[activeCategory] || categories[0]
  const current = categories.find((category) => category.key === filter) || categories[0]
  const visiblePieces = useMemo(
    () => (filter === 'all' ? products : products.filter(current.match)),
    [products, filter, current],
  )

  const newArrivals = useMemo(() => {
    const fresh = products.filter((product) => product.category.toLowerCase() === 'new arrival')
    const pool = fresh.length >= 5 ? fresh : products
    return pool.slice(0, 5)
  }, [products])
  const feature = newArrivals[0]
  const lead = newArrivals.slice(1, 5)
  const picks = products.slice(0, 4)
  const salePieces = products.filter(
    (product) => product.compareAtCents > product.priceCents,
  )

  const chooseCategory = (key) => {
    setFilter(key)
    scrollToAllPieces()
  }

  return (
    <div className="home-view">
      <section id="new-arrivals" className="home-sec" aria-labelledby="h-new" tabIndex={-1}>
        <Reveal className="section-head first">
          <h2 id="h-new">New Arrival</h2>
        </Reveal>

        {loading && products.length === 0 && (
          <div className="home-skeleton" aria-busy="true" aria-label="Loading the collection">
            <div className="home-skeleton-feature shimmer" />
            <div className="grid">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="skeleton-card" key={index}>
                  <span className="skeleton-tile shimmer" />
                  <span className="skeleton-line shimmer short" />
                  <span className="skeleton-line shimmer" />
                  <span className="skeleton-line shimmer tiny" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && error && products.length === 0 && (
          <div className="state-card">
            <h3>The collection is resting.</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-line" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {feature && (
          <div className="lead">
            <FeatureProduct product={feature} index={0} />
            <div className="grid">
              {lead.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index + 1} />
              ))}
            </div>
          </div>
        )}
      </section>

      {picks.length > 0 && (
        <section id="picks" className="home-sec picks" aria-labelledby="h-picks">
          <Reveal className="section-head">
            <h2 id="h-picks">Our top picks</h2>
          </Reveal>
          <div className="grid picks-grid">
            {picks.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section id="categories" className="home-sec cats-section" aria-labelledby="h-cats">
          <Reveal className="section-head">
            <h2 id="h-cats">Shop by category</h2>
          </Reveal>

          <Reveal className="cats">
            {categories.map((category, index) => (
              <button
                type="button"
                className="cat"
                key={category.key}
                onClick={() => chooseCategory(category.key)}
              >
                <CategoryVisual tone={category.tone} />
                <span className="cat-text">
                  <span className="cat-label">{category.label}</span>
                  <span className="cat-count">
                    {category.count} {category.count === 1 ? 'piece' : 'pieces'}
                  </span>
                </span>
              </button>
            ))}
          </Reveal>

          <Reveal className="cats-index" delay={80}>
            <ul className="ci-list">
              {categories.map((category, index) => (
                <li key={category.key}>
                  <button
                    type="button"
                    className={`ci-row${index === activeCategory ? ' on' : ''}`}
                    onMouseEnter={() => setActiveCategory(index)}
                    onFocus={() => setActiveCategory(index)}
                    onClick={() => chooseCategory(category.key)}
                  >
                    <span className="ci-name">{category.label}</span>
                    <span className="ci-blurb">{category.blurb}</span>
                    <ArrowRightIcon />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="ci-stage"
              onClick={() => chooseCategory(active.key)}
              aria-label={`Shop ${active.label}`}
            >
              <CategoryVisual tone={active.tone} />
            </button>
          </Reveal>
        </section>
      )}

      {salePieces.length > 0 && (
        <section id="sale" className="home-sec sale" aria-labelledby="h-sale">
          <Reveal className="section-head">
            <h2 id="h-sale">On sale</h2>
            <button type="button" className="see-all" onClick={() => chooseCategory('all')}>
              See all
            </button>
          </Reveal>
          <div className="grid sale-grid">
            {salePieces.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </section>
      )}

      <section id="all-pieces" className="home-sec all-pieces" aria-labelledby="h-all-pieces" tabIndex={-1}>
        <Reveal className="section-head">
          <h2 id="h-all-pieces">{current.label}</h2>
          <span className="count">
            {loading ? 'Loading pieces…' : `${visiblePieces.length} ${visiblePieces.length === 1 ? 'piece' : 'pieces'}`}
          </span>
        </Reveal>

        {!loading && visiblePieces.length === 0 && (
          <div className="state-card">
            <h3>Nothing here just yet.</h3>
            <p>This edit is resting. View all pieces or check back soon.</p>
            <button type="button" className="btn btn-line" onClick={() => chooseCategory('all')}>
              View all pieces
            </button>
          </div>
        )}

        {visiblePieces.length > 0 && (
          <div className="grid all-grid">
            {visiblePieces.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}

        <Reveal className="list-more">
          {filter === 'all' ? (
            <a
              className="btn btn-line"
              href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I would like help choosing a piece.')}
              target="_blank"
              rel="noreferrer"
            >
              Talk to the house
            </a>
          ) : (
            <button type="button" className="btn btn-line" onClick={() => chooseCategory('all')}>
              View all pieces
            </button>
          )}
        </Reveal>
      </section>
    </div>
  )
}
