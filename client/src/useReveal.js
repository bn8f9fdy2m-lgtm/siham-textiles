import { useEffect, useRef } from 'react'

const REVEALED = 'is-revealed'
let sharedObserver = null

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function getObserver() {
  if (sharedObserver || typeof IntersectionObserver === 'undefined') {
    return sharedObserver
  }

  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add(REVEALED)
        sharedObserver.unobserve(entry.target)
      }
    },
    // The large top margin means anything already scrolled past still counts
    // as visible, so fast jumps never strand a hidden block above the fold.
    { root: null, rootMargin: '9999px 0px -8% 0px', threshold: 0.12 },
  )

  return sharedObserver
}

/**
 * Reveals an element once it scrolls into view.
 *
 * Returns a ref to attach to the element that should animate in. The element
 * must also carry the `reveal` class so the stylesheet knows to hide it while
 * it waits. If IntersectionObserver is unavailable — or the visitor prefers
 * reduced motion — the element is shown immediately.
 */
export default function useReveal({ delay = 0 } = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined

    if (delay > 0) {
      element.style.setProperty('--reveal-delay', `${delay}ms`)
    }

    const revealNow = () => element.classList.add(REVEALED)

    if (prefersReducedMotion()) {
      revealNow()
      return undefined
    }

    const observer = getObserver()
    if (!observer) {
      revealNow()
      return undefined
    }

    observer.observe(element)

    // Failsafe: never leave content permanently hidden if a reveal is missed.
    const failsafe = window.setTimeout(() => {
      const rect = element.getBoundingClientRect()
      if (rect.bottom > 0 && rect.top < window.innerHeight) revealNow()
    }, 1600)

    return () => {
      window.clearTimeout(failsafe)
      observer.unobserve(element)
    }
  }, [delay])

  return ref
}
