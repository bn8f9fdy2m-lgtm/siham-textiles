// Per-route SEO metadata for the single-page storefront.
// Googlebot executes this JS, so titles/descriptions/canonicals are applied
// before React renders. The static tags in index.html act as the fallback.

export const SITE_URL = 'https://sihamtextiles.vercel.app'

const PAGES = {
  home: {
    title: 'Siham Textiles — Hand-finished Dirac & Abaya Atelier',
    description:
      'Discover hand-finished dirac and abaya sets from Siham Textiles, made in Addis Ababa. Explore the collection, order on WhatsApp, and track your order.',
    path: '/',
    robots: 'index,follow,max-image-preview:large',
  },
  contact: {
    title: 'Contact — Siham Textiles',
    description:
      'Reach the Siham Textiles atelier in Addis Ababa for sizing, fabric and delivery questions on our hand-finished dirac and abaya pieces.',
    path: '/contact',
    robots: 'index,follow',
  },
  privacy: {
    title: 'Privacy Policy — Siham Textiles',
    description:
      'How Siham Textiles collects, uses and protects the information you share when you shop our dirac and abaya collection.',
    path: '/privacy',
    robots: 'index,follow',
  },
  track: {
    title: 'Track your order — Siham Textiles',
    description: 'Follow the progress of your Siham Textiles order using your order reference.',
    path: '/track',
    robots: 'noindex,follow',
  },
  admin: {
    title: 'Studio — Siham Textiles',
    description: 'Private order and catalogue studio for Siham Textiles.',
    path: '/admin',
    robots: 'noindex,nofollow,noarchive',
  },
}

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    document.head.appendChild(el)
  }
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value))
  return el
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function applySeo(name = 'home') {
  if (typeof document === 'undefined') return

  const page = PAGES[name] || PAGES.home
  const url = SITE_URL + page.path
  const image = SITE_URL + '/og-image.png'

  document.title = page.title

  upsertMeta('meta[name="description"]', { name: 'description', content: page.description })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: page.robots })
  upsertLink('canonical', url)

  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: page.title })
  upsertMeta('meta[property="og:description"]', {
    property: 'og:description',
    content: page.description,
  })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[property="og:site_name"]', {
    property: 'og:site_name',
    content: 'Siham Textiles',
  })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
  upsertMeta('meta[property="og:image:alt"]', {
    property: 'og:image:alt',
    content: 'Siham Textiles — hand-finished dirac and abaya atelier',
  })

  upsertMeta('meta[name="twitter:card"]', {
    name: 'twitter:card',
    content: 'summary_large_image',
  })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: page.title })
  upsertMeta('meta[name="twitter:description"]', {
    name: 'twitter:description',
    content: page.description,
  })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
}
