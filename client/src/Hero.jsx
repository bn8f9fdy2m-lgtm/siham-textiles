import { DamaskPattern, EmbroideryMotif } from './Motif.jsx'

export default function Hero() {
  return (
    <section className="atelier-hero" aria-label="Textile feature">
      <div className="container atelier-hero-grid">
        <figure className="atelier-swatch">
          <div className="atelier-swatch-field" aria-hidden="true">
            <DamaskPattern className="atelier-swatch-damask" />
            <EmbroideryMotif className="atelier-swatch-motif" />
            <span className="atelier-swatch-number">01</span>
            <span className="atelier-swatch-weave" />
          </div>
          <figcaption className="atelier-swatch-caption">
            <span>Siham Textiles</span>
            <span>Hand finished</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
