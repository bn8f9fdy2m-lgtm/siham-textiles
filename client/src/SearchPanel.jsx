import { useEffect, useMemo, useRef, useState } from 'react'
import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { CloseIcon, SearchIcon, WhatsAppIcon } from './Icons.jsx'
import { money, waLink } from './utils.js'

const SUGGESTIONS = ['New Arrival', 'Limited']

export default function SearchPanel() {
  const { searchOpen, setSearchOpen, products, openProduct, loading, store } = useShop()
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (!searchOpen) return undefined
    setQuery('')
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80)
    const onKey = (event) => {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [searchOpen, setSearchOpen])

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return products.slice(0, 6)
    return products
      .filter((product) =>
        [product.name, product.category, product.description]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      )
      .slice(0, 8)
  }, [products, query])

  if (!searchOpen) return null

  return (
    <div className="overlay search-overlay is-visible" onClick={() => setSearchOpen(false)}>
      <div
        className="search-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Search the collection"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="search-bar">
          <SearchIcon />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pieces, fabrics, styles…"
            aria-label="Search pieces"
            autoComplete="off"
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="search-content">
          <div className="search-head">
            <span className="eyebrow">{query ? 'Results' : 'A first look'}</span>
            <span>
              {loading ? 'Loading' : `${results.length} ${results.length === 1 ? 'piece' : 'pieces'}`}
            </span>
          </div>

          {!query && (
            <div className="search-suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="filter-chip"
                  onClick={() => setQuery(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {results.length > 0 ? (
            <div className="search-results">
              {results.map((product, index) => (
                <button
                  type="button"
                  className="search-result"
                  key={product.id}
                  onClick={() => openProduct(product)}
                >
                  <span className="search-thumb">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" />
                    ) : (
                      <ProductPlaceholder product={product} index={index} />
                    )}
                  </span>
                  <span className="search-result-copy">
                    <small>{product.category}</small>
                    <strong>{product.name}</strong>
                    <span className={product.soldOut ? 'is-muted' : ''}>
                      {product.soldOut ? 'Sold out' : money(product.priceCents)}
                    </span>
                  </span>
                  <span className="search-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="search-empty">
              <h3>No pieces found.</h3>
              <p>
                Try a different word, or message the house and we will find
                something for you.
              </p>
              <a
                className="button button-dark button-small"
                href={waLink(store.whatsapp, `Hello Siham Textiles and Textiles, I am looking for ${query || 'a new dirac'}.`)}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon />
                Ask the house
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
