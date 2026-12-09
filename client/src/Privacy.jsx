import { useEffect, useState } from 'react'
import { MailIcon, PhoneIcon, WhatsAppIcon } from './Icons.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { phoneHref, waLink } from './utils.js'

const FALLBACK_STORE = {
  email: 'hello@sihamtextiles.com',
  phone: '+251-928414394',
  whatsapp: '251928414394',
}

export default function Privacy() {
  const [store, setStore] = useState(FALLBACK_STORE)

  useEffect(() => {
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
    <div className="legal-page">
      <header className="legal-top">
        <a className="wordmark" href="/" aria-label="Siham Textiles and Textiles home">
          <span className="wordmark-name">Siham</span>
          <span className="wordmark-k">
            Textiles<span className="wordmark-dot">.</span>
          </span>
        </a>
        <div className="track-top-actions">
          <ThemeToggle />
          <a className="legal-back" href="/">
            Back to the store
          </a>
        </div>
      </header>

      <main className="legal-main">
        <span className="eyebrow">Privacy</span>
        <h1>Privacy policy</h1>
        <p className="legal-updated">Last updated: 7 December 2026</p>

        <p className="legal-lede">
          This policy explains what Siham Textiles and Textiles collects when you use this
          website, why we collect it, who we share it with, and the choices you have.
        </p>

        <section>
          <h2>Who we are</h2>
          <p>
            Siham Textiles and Textiles is a house for dirac and abaya sets. We are
            responsible for the personal data described on this page. You can
            reach us at <a href={`mailto:${store.email}`}>{store.email}</a> or{' '}
            <a href={phoneHref(store.phone)}>{store.phone}</a>.
          </p>
        </section>

        <section>
          <h2>What we collect</h2>
          <p>When you place an order we collect:</p>
          <ul>
            <li>your full name</li>
            <li>your mobile number</li>
            <li>your city and delivery address</li>
            <li>any order note you choose to add</li>
            <li>the pieces, quantities and prices in your order</li>
            <li>your payment preference, cash on delivery or Telebirr</li>
          </ul>
          <p>
            We also keep basic technical logs such as your IP address, the pages and API
            requests you make, and the time of the request. These logs help us keep the
            site secure and diagnose faults.
          </p>
          <p>
            Your bag is stored in your own browser using local storage. It is not sent to
            us until you place an order.
          </p>
        </section>

        <section>
          <h2>What we do not collect</h2>
          <ul>
            <li>We do not take or store card numbers. Payment is confirmed by phone.</li>
            <li>We do not create customer accounts or store customer passwords.</li>
            <li>We do not use advertising trackers, social pixels or analytics profiles.</li>
            <li>We do not collect government ID, biometric data or location history.</li>
          </ul>
        </section>

        <section>
          <h2>Why we use your data</h2>
          <ul>
            <li>To confirm your order and arrange delivery.</li>
            <li>To let you check your order status with your order number and phone.</li>
            <li>To contact you about the order, sizing, fabric or delivery.</li>
            <li>To keep records of sales, stock and cancellations.</li>
            <li>To prevent spam, fraud and abuse of the order form.</li>
            <li>To keep the website and studio secure.</li>
          </ul>
          <p>
            We rely on your request to place an order, our need to fulfil that order, and
            our legitimate interest in keeping the service secure.
          </p>
        </section>

        <section>
          <h2>Cookies and local storage</h2>
          <ul>
            <li>
              <strong>Studio session cookie.</strong> Staff sign in with an essential,
              secure, HttpOnly cookie named <code>siham_admin</code>. It expires after 12
              hours. It is not used for tracking or advertising.
            </li>
            <li>
              <strong>Bag storage.</strong> Your bag is kept in local storage under the key{' '}
              <code>siham_cart_v1</code> so it survives a page refresh. You can clear it
              from your browser settings at any time.
            </li>
          </ul>
          <p>
            We do not use advertising cookies, so we do not show a cookie consent banner.
            If we add non essential cookies in future, we will ask for consent first.
          </p>
        </section>

        <section>
          <h2>Who we share it with</h2>
          <p>We share personal data only when it is needed to run the shop:</p>
          <ul>
            <li>
              <strong>Supabase</strong> processes and stores order records and product
              photographs for the shop. Our website hosting provider stores and serves
              the website and server application.
            </li>
            <li>
              <strong>Cloudflare</strong>, if it is enabled for the domain, processes
              requests at the network edge for security and performance.
            </li>
            <li>
              <strong>Our delivery partners</strong> receive the name, phone number and
              address needed to deliver your order.
            </li>
            <li>
              <strong>WhatsApp (Meta)</strong> opens only when you choose to tap a WhatsApp
              link. Your use of WhatsApp is governed by Meta's own privacy policy.
            </li>
            <li>
              <strong>Our email provider</strong> processes messages you send to our
              contact address.
            </li>
          </ul>
          <p>
            We do not sell personal data, and we do not share it with advertising networks
            or data brokers.
          </p>
        </section>

        <section>
          <h2>AI and automated decisions</h2>
          <p>
            This website does not use AI, machine learning, automated profiling or an AI
            chatbot. Orders are reviewed by our staff. No decision that affects you is made
            automatically.
          </p>
        </section>

        <section>
          <h2>How long we keep it</h2>
          <ul>
            <li>Order records: up to 24 months for sales, delivery and dispute records.</li>
            <li>Server logs: up to 30 days, unless needed to investigate abuse.</li>
            <li>Database backup retention follows the shop's Supabase project settings.</li>
            <li>Product photographs: until they are replaced or removed by staff.</li>
            <li>Bag data: stored in your browser until you clear it or place an order.</li>
          </ul>
          <p>
            You can ask us to delete your order data sooner. We may keep the minimum
            records needed to meet a legal or accounting obligation.
          </p>
        </section>

        <section>
          <h2>How we protect it</h2>
          <ul>
            <li>Traffic is encrypted with HTTPS in production.</li>
            <li>The studio is protected by a hashed password, rate limits and optional two step login.</li>
            <li>Customer records are stored in a Supabase database with row-level security.</li>
            <li>Uploaded images are re encoded and stripped of metadata.</li>
            <li>Only authorised staff can see orders and customer details.</li>
          </ul>
          <p>
            No system is completely secure. If you believe your data has been exposed,
            contact us immediately at <a href={`mailto:${store.email}`}>{store.email}</a>.
          </p>
        </section>

        <section>
          <h2>Your choices and rights</h2>
          <p>You can ask us to:</p>
          <ul>
            <li>confirm what personal data we hold about you</li>
            <li>correct a wrong name, phone number or address</li>
            <li>delete your order data, where we are not required to keep it</li>
            <li>stop using your data for a specific purpose</li>
          </ul>
          <p>
            Contact us at <a href={`mailto:${store.email}`}>{store.email}</a> or{' '}
            <a href={phoneHref(store.phone)}>{store.phone}</a>. We will respond within a
            reasonable time. You may also complain to the relevant data protection
            authority in your country.
          </p>
        </section>

        <section>
          <h2>Children</h2>
          <p>
            This shop is intended for adults. We do not knowingly collect personal data
            from children under 18. If you believe a child has sent us an order, contact us
            and we will delete it.
          </p>
        </section>

        <section>
          <h2>Changes to this policy</h2>
          <p>
            We may update this policy when our services change. The date at the top shows
            the latest version. Material changes will be announced on this page.
          </p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>
            Questions about privacy can be sent to{' '}
            <a href={`mailto:${store.email}`}>{store.email}</a>. You can also reach the
            house on{' '}
            <a href={waLink(store.whatsapp)} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            .
          </p>
          <div className="legal-contact">
            <a href={`mailto:${store.email}`}>
              <MailIcon />
              {store.email}
            </a>
            <a href={phoneHref(store.phone)}>
              <PhoneIcon />
              {store.phone}
            </a>
            <a href={waLink(store.whatsapp)} target="_blank" rel="noreferrer">
              <WhatsAppIcon />
              WhatsApp
            </a>
          </div>
        </section>
      </main>

      <footer className="legal-foot">
        <span>© {new Date().getFullYear()} Siham Textiles and Textiles.</span>
        <a href="/">Storefront</a>
      </footer>
    </div>
  )
}
