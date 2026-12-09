import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AdminApp from './AdminApp.jsx'
import Privacy from './Privacy.jsx'
import Track from './Track.jsx'
import Contact from './Contact.jsx'
import { applySeo } from './seo.js'
import './styles.css'

const path = window.location.pathname
const isStudio = path.startsWith('/admin')
const isPrivacy = path.startsWith('/privacy')
const isTrack = path.startsWith('/track')
const isContact = path.startsWith('/contact')

applySeo(isStudio ? 'admin' : isTrack ? 'track' : isPrivacy ? 'privacy' : isContact ? 'contact' : 'home')

document.body.classList.toggle('storefront', !isStudio && !isPrivacy && !isTrack)

const canReveal =
  document.body.classList.contains('storefront') &&
  typeof IntersectionObserver !== 'undefined' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (canReveal) {
  document.documentElement.classList.add('has-reveal')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isStudio ? (
      <AdminApp />
    ) : isPrivacy ? (
      <Privacy />
    ) : isTrack ? (
      <Track />
    ) : isContact ? (
      <Contact />
    ) : (
      <App />
    )}
  </StrictMode>,
)
