import { useShop } from './ShopContext.jsx'
import { DamaskPattern, EmbroideryMotif } from './Motif.jsx'
import { ArrowRightIcon, WhatsAppIcon } from './Icons.jsx'
import { waLink } from './utils.js'

const NOTES = [
  {
    number: '01',
    tone: 0,
    kicker: 'A short guide',
    title: 'Choosing your first dirac',
    blurb: 'Fabric, fall and the fit that feels like you, from the first fitting to the final stitch.',
    message: 'Hello Siham Textiles and Textiles, I would like help choosing my first dirac.',
  },
  {
    number: '02',
    tone: 3,
    kicker: 'Fabric notes',
    title: 'A note on drape',
    blurb: 'Why we choose soft, fluid cloth that moves with the day and settles beautifully.',
    message: 'Hello Siham Textiles and Textiles, I would like to ask about your fabrics and drape.',
  },
  {
    number: '03',
    tone: 5,
    kicker: 'Special days',
    title: 'Dressing for the celebration',
    blurb: 'What to wear for a wedding, a holiday or the quiet dinner in between.',
    message: 'Hello Siham Textiles and Textiles, I would like help choosing an outfit for a special day.',
  },
]

const MATERIALS = [
  { name: 'Ethiopian cotton', note: 'Soft, breathable, everyday' },
  { name: 'Silk blend', note: 'Light with a quiet sheen' },
  { name: 'Hand embroidery', note: 'Finished one piece at a time' },
  { name: 'Made to measure', note: 'Fit notes taken with care' },
  { name: 'Small batch', note: 'Limited runs, no repeats' },
  { name: 'House finish', note: 'Checked by our team' },
]

export default function Story() {
  const { store } = useShop()

  return (
    <>
      <section id="journal" className="journal-section">
        <div className="container">
          <div className="journal-top">
            <div>
              <span className="eyebrow">Our craft</span>
              <h2>From the house</h2>
            </div>
            <p>
              Notes on fabric, fit and the pieces we make. Our house is devoted to
              the dirac: the graceful, traditional set worn for weddings, holidays and
              the quiet celebrations in between.
            </p>
          </div>

          <div className="stories">
            {NOTES.map((note) => (
              <a
                className="story-card"
                key={note.number}
                href={waLink(store.whatsapp, note.message)}
                target="_blank"
                rel="noreferrer"
              >
                <span className={`story-media tone-${note.tone}`} aria-hidden="true">
                  <DamaskPattern className="story-damask" />
                  <EmbroideryMotif className="story-motif" />
                  <span className="story-number">{note.number}</span>
                </span>
                <span className="story-body">
                  <span className="story-kicker">{note.kicker}</span>
                  <span className="story-title">{note.title}</span>
                  <span className="story-blurb">{note.blurb}</span>
                  <span className="story-link">
                    Ask the house
                    <ArrowRightIcon />
                  </span>
                </span>
              </a>
            ))}
          </div>

          <blockquote className="journal-quote">
            <p>
              Elegance is not about being noticed. It is about being remembered.
            </p>
            <footer>
              <span>House note</span>
              <a
                href={waLink(store.whatsapp, 'Hello Siham Textiles and Textiles, I would like to visit the house.')}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon />
                Visit the house
              </a>
            </footer>
          </blockquote>
        </div>
      </section>

      <section id="materials" className="materials-section">
        <div className="container">
          <div className="section-head">
            <h2>Our materials</h2>
            <span className="materials-note">Chosen for the way they fall</span>
          </div>
          <ul className="materials">
            {MATERIALS.map((material) => (
              <li key={material.name}>
                <strong>{material.name}</strong>
                <span>{material.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
