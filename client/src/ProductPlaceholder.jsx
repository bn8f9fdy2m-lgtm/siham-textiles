export default function ProductPlaceholder({ product, index = 0, large = false }) {
  const tone = ((Number(product?.id) || index + 1) - 1) % 6
  const number = String(product?.sortOrder || index + 1).padStart(2, '0')

  return (
    <div
      className={`product-placeholder tone-${tone}${large ? ' is-large' : ''}`}
      aria-hidden="true"
    >
      <span className="placeholder-caption">Siham Textiles and Textiles</span>
    </div>
  )
}
