import { useEffect, useState } from 'react'

const DURATION = 2950

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Opening moment: two cloth panels part to reveal the house name, then fade out.
 * Purely decorative — screen readers see the site immediately, and any click,
 * key press or scroll dismisses it.
 */
export default function Intro() {
  const [done, setDone] = useState(prefersReducedMotion)

  useEffect(() => {
    if (done) return undefined

    document.documentElement.classList.add('intro-running')

    const timer = window.setTimeout(() => setDone(true), DURATION)
    const skip = () => setDone(true)

    window.addEventListener('pointerdown', skip, { once: true })
    window.addEventListener('keydown', skip, { once: true })
    window.addEventListener('wheel', skip, { once: true, passive: true })

    return () => {
      window.clearTimeout(timer)
      document.documentElement.classList.remove('intro-running')
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
    }
  }, [done])

  if (done) return null

  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-blur" />
      <div className="intro-panel intro-panel-left" />
      <div className="intro-panel intro-panel-right" />

      <div className="intro-center">
        <span className="intro-mark">
          Siham Textiles<span className="intro-dot">.</span>
        </span>
        <span className="intro-rule" />
        <span className="intro-tag">Textiles &amp; Abaya Atelier</span>
      </div>
    </div>
  )
}
