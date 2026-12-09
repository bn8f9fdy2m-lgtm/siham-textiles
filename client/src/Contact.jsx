import { useEffect, useState } from 'react'
import { MailIcon, PhoneIcon, WhatsAppIcon } from './Icons.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { phoneHref, waLink } from './utils.js'

const FALLBACK_STORE = {
  email: 'hello@sihamtextiles.com',
  phone: '+251-928414394',
  whatsapp: '251928414394',
}

export default function Contact() {
  const [store, setStore] = useState(FALLBACK_STORE)

  useEffect(() => {
    document.title = 'Contact | Siham Textiles.'
    let active = true
    fetch('/api/config')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data?.store) setStore({ ...FALLBACK_STORE, ...data.store })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="legal-page contact-page">
      <header className="legal-top">
        <a className="wordmark" href="/" aria-label="Siham Textiles and Textiles home">
          <span className="wordmark-name">Siham</span>
          <span className="wordmark-k">
            Textiles<span className="wordmark-dot">.</span>
          </span>
        </a>
        <div className="track-top-actions">
          <ThemeToggle />
          <a className="legal-back" href="/">Back to the store</a>
        </div>
      </header>

      <main className="legal-main contact-main">
        <span className="eyebrow">Contact</span>
        <h1>We’re here to help.</h1>
        <p className="legal-lede">
          Questions about sizing, fabric or delivery? Choose the way you’d like to reach us.
        </p>

        <div className="contact-options">
          <a
            className="contact-option"
            href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I have a question.')}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon />
            <span><strong>WhatsApp</strong><small>Chat with us</small></span>
          </a>
          <a className="contact-option" href={phoneHref(store.phone)}>
            <PhoneIcon />
            <span><strong>Call us</strong><small>{store.phone}</small></span>
          </a>
          <a className="contact-option" href={`mailto:${store.email}`}>
            <MailIcon />
            <span><strong>Email</strong><small>{store.email}</small></span>
          </a>
        </div>
      </main>
    </div>
  )
}
