import { useShop } from './ShopContext.jsx'
import ProductPlaceholder from './ProductPlaceholder.jsx'
import { InstagramIcon, MailIcon, PhoneIcon, TikTokIcon, WhatsAppIcon } from './Icons.jsx'
import { money, phoneHref, waLink } from './utils.js'
import Reveal from './Reveal.jsx'

function scrollToId(id) {
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, 40)
}

export default function Footer() {
  const { store, products, openProduct } = useShop()
  const featured = products.slice(0, 3)

  const goSection = (id) => {
    if (id === 'all-pieces') {
      document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    scrollToId(id)
  }

  return (
    <footer id="contact" className="ae-foot">
      <div className="ae-foot-inner">
        <Reveal className="ae-foot-block ae-foot-brand">
          <a className="ae-foot-logo" href="/" aria-label="Siham Textiles and Textiles home">
            Siham Textiles<span className="ae-logo-dot">.</span>
          </a>
          <p>
            Hand finished dirac and abaya sets, made in small numbers with care in every detail.
          </p>
          <p className="ae-foot-phones">
            Order by phone
            <a href={phoneHref(store.phone)}>{store.phone}</a>
          </p>
          <ul className="ae-foot-socials">
            <li>
              <a href={waLink(store.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <WhatsAppIcon />
              </a>
            </li>
            <li>
              <a href={`mailto:${store.email}`} aria-label="Email">
                <MailIcon />
              </a>
            </li>
            <li>
              <a href={phoneHref(store.phone)} aria-label="Phone">
                <PhoneIcon />
              </a>
            </li>
            <li>
              <a href="https://www.instagram.com/sihamseidhassen/" target="_blank" rel="noreferrer" aria-label="Instagram @sihamseidhassen">
                <InstagramIcon />
                <span>@sihamseidhassen</span>
              </a>
            </li>
            <li>
              <a href="https://www.tiktok.com/@sihamtextiles_" target="_blank" rel="noreferrer" aria-label="TikTok @sihamtextiles_">
                <TikTokIcon />
                <span>@sihamtextiles_</span>
              </a>
            </li>
          </ul>
        </Reveal>

        <Reveal className="ae-foot-block" delay={90}>
          <h2>Products</h2>
          <ul className="ae-foot-products">
            {featured.map((product, index) => (
              <li key={product.id}>
                <button type="button" onClick={() => openProduct(product)}>
                  <span className="ae-foot-thumb">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" loading="lazy" />
                    ) : (
                      <ProductPlaceholder product={product} index={index} />
                    )}
                  </span>
                  <span className="ae-foot-product-copy">
                    <span className="ae-foot-name">
                      {product.category} | {product.name}
                    </span>
                    <span className="ae-foot-price">
                      {product.soldOut ? 'Sold out' : money(product.priceCents)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="ae-foot-block" delay={160}>
          <h2>Pages</h2>
          <ul className="ae-foot-pages">
            <li>
              <button type="button" onClick={() => goSection('new-arrivals')}>
                Shop all
              </button>
            </li>
            <li>
              <button type="button" onClick={() => goSection('new-arrivals')}>
                New Arrival
              </button>
            </li>
            <li>
              <button type="button" onClick={() => goSection('sale')}>
                On sale
              </button>
            </li>
            <li>
              <button type="button" onClick={() => goSection('contact')}>
                The house
              </button>
            </li>
            <li>
              <a href="/track">Track order</a>
            </li>
            <li>
              <a href="/privacy">Privacy policy</a>
            </li>
          </ul>
        </Reveal>

        <Reveal className="ae-foot-block" delay={230}>
          <h2>Connect</h2>
          <p>Questions about a piece? Message the house.</p>
          <a
            className="button button-dark button-small ae-foot-wa"
            href={waLink(
              store.whatsapp,
              'Hello Siham Textiles and Textiles, I have a question about the collection.',
            )}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon />
            Message us
          </a>
          <a className="ae-foot-mail" href={`mailto:${store.email}`}>
            {store.email}
          </a>
        </Reveal>
      </div>

      <div className="ae-foot-bottom">
        <p>
          Copyright {new Date().getFullYear()} <strong>Siham Textiles and Textiles</strong>. All rights
          reserved.
        </p>
      </div>
    </footer>
  )
}
