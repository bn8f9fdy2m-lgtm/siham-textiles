import { useEffect, useState } from 'react'
import { useShop } from './ShopContext.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import {
  BagIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  PhoneIcon,
  SearchIcon,
  WhatsAppIcon,
} from './Icons.jsx'
import { phoneHref, waLink } from './utils.js'

function scrollToId(id) {
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 80)
}

const NAV = [
  { label: 'All pieces', id: 'all-pieces' },
  { label: 'Track order', href: '/track' },
]

export default function Header() {
  const {
    cartCount,
    openCart,
    openMenu,
    openSearch,
    openWishlist,
    wishlistCount,
    menuOpen,
    setMenuOpen,
    store,
  } = useShop()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, setMenuOpen])

  const goSection = (id) => {
    setMenuOpen(false)
    scrollToId(id)
  }

  const toggleMenu = () => {
    if (menuOpen) {
      setMenuOpen(false)
      return
    }
    openMenu()
  }

  return (
    <>
      <header className={`ae-head${scrolled ? ' is-scrolled' : ''}`}>
        <a className="ae-logo" href="/" aria-label="Siham Textiles and Textiles home">
          Siham Textiles<span className="ae-logo-dot">.</span>
        </a>
        <button
          type="button"
          className="ae-search-pill ae-head-search"
          onClick={openSearch}
          aria-label="Search the collection"
        >
          <SearchIcon />
          <span>Search</span>
        </button>
      </header>

      <aside className={`ae-rail${scrolled ? ' is-scrolled' : ''}`} aria-label="Store tools">
        <a className="ae-rail-mark" href="/" aria-label="Siham Textiles and Textiles home">
          <span className="ae-rail-initial">S</span>
          <span className="ae-rail-name">Siham Textiles</span>
          <span className="ae-logo-dot">.</span>
        </a>

        <button
          type="button"
          className="ae-search-pill ae-rail-search-pill"
          onClick={openSearch}
          aria-label="Search the collection"
        >
          <SearchIcon />
          <span>Search</span>
        </button>

        <div className="ae-rail-tools">
          <button
            type="button"
            className="ae-rail-btn"
            onClick={toggleMenu}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            title={menuOpen ? 'Close menu' : 'Menu'}
          >
            <MenuIcon />
          </button>

          <button
            type="button"
            className="ae-rail-btn ae-rail-heart"
            onClick={openWishlist}
            aria-label={`Open liked pieces, ${wishlistCount} saved`}
            title="Liked pieces"
          >
            <HeartIcon className={wishlistCount > 0 ? 'is-filled' : ''} />
            {wishlistCount > 0 && (
              <span className="ae-rail-count">
                {wishlistCount > 99 ? '99+' : wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="ae-rail-btn"
            onClick={openCart}
            aria-label={`Open bag, ${cartCount} items`}
            title="Bag"
          >
            <BagIcon />
            {cartCount > 0 && (
              <span className="ae-rail-count">{cartCount > 99 ? '99+' : cartCount}</span>
            )}
          </button>
        </div>

        <div className="ae-rail-foot">
          <ThemeToggle className="ae-rail-theme" />
        </div>
      </aside>

      <div
        className={`ae-scrim${menuOpen ? ' is-on' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`ae-drawer${menuOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!menuOpen}
      >
        <div className="ae-drawer-head">
          <a className="ae-logo" href="/" aria-label="Siham Textiles and Textiles home">
            Siham Textiles<span className="ae-logo-dot">.</span>
          </a>
          <button
            type="button"
            className="ae-icon-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="ae-drawer-nav" aria-label="Shop navigation">
          {NAV.map((item) => {
            const content = <strong>{item.label}</strong>
            return item.href ? (
              <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)}>{content}</a>
            ) : (
              <button key={item.label} type="button" onClick={() => goSection(item.id)}>{content}</button>
            )
          })}
          <button
            type="button"
            className="ae-drawer-icon-link ae-drawer-liked"
            onClick={() => {
              setMenuOpen(false)
              openWishlist()
            }}
            aria-label={`Liked pieces${wishlistCount > 0 ? `, ${wishlistCount} saved` : ''}`}
          >
            <HeartIcon className={wishlistCount > 0 ? 'is-filled' : ''} />
            <strong>Liked pieces{wishlistCount > 0 ? ` (${wishlistCount})` : ''}</strong>
          </button>
          <a href="/contact" onClick={() => setMenuOpen(false)}>
            <strong>Contact</strong>
          </a>
        </nav>

        <div className="ae-drawer-mode">
          <span>Dark mode</span>
          <ThemeToggle className="ae-drawer-theme" />
        </div>

        <div className="ae-drawer-foot">
          <p className="ae-drawer-kicker">Need a hand?</p>
          <p>Sizing, fabric or delivery: we are happy to help you choose.</p>
          <a
            className="button button-dark button-small"
            href={waLink(
              store.whatsapp,
              'Hello Siham Textiles and Textiles, I would like some help choosing a dirac.',
            )}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon />
            Chat on WhatsApp
          </a>
          <a className="ae-drawer-phone" href={phoneHref(store.phone)}>
            <PhoneIcon />
            {store.phone}
          </a>
        </div>
      </aside>
    </>
  )
}
