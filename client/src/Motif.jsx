export function EmbroideryMotif({ className = '' }) {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <svg
      className={className}
      viewBox="0 0 300 400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.05"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M150 388V116" opacity=".7" />
      <path d="M150 330c-38-10-68-38-76-78 38 2 68 26 76 58" opacity=".75" />
      <path d="M150 330c38-10 68-38 76-78-38 2-68 26-76 58" opacity=".75" />
      <path d="M150 276c-28-11-46-34-50-64 30 4 50 24 50 48" opacity=".55" />
      <path d="M150 276c28-11 46-34 50-64-30 4-50 24-50 48" opacity=".55" />
      <path d="M150 222c-19-9-31-25-34-48 22 4 34 19 34 36" opacity=".4" />
      <path d="M150 222c19-9 31-25 34-48-22 4-34 19-34 36" opacity=".4" />

      <g transform="translate(150 116)">
        {petals.map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-33"
            rx="12"
            ry="34"
            transform={`rotate(${angle})`}
            opacity=".7"
          />
        ))}
        <circle r="12" opacity=".85" />
        <circle r="4.5" opacity=".9" />
      </g>

      <g transform="translate(84 306)" opacity=".85">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-11"
            rx="4.5"
            ry="12"
            transform={`rotate(${angle})`}
          />
        ))}
        <circle r="3" />
      </g>

      <g transform="translate(216 306)" opacity=".85">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-11"
            rx="4.5"
            ry="12"
            transform={`rotate(${angle})`}
          />
        ))}
        <circle r="3" />
      </g>

      <g opacity=".55" strokeDasharray="2 7">
        <path d="M64 360c22-20 43-30 86-30s64 10 86 30" />
        <path d="M78 378c19-14 40-21 72-21s53 7 72 21" />
      </g>
    </svg>
  )
}

export function DamaskPattern({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="siham-damask" width="60" height="60" patternUnits="userSpaceOnUse">
          <path
            d="M30 6c5 8 5 14 0 20-5-6-5-12 0-20Zm0 28c5 8 5 14 0 20-5-6-5-12 0-20ZM8 30c8-5 14-5 20 0-6 5-12 5-20 0Zm24 0c8-5 14-5 20 0-6 5-12 5-20 0Z"
            fill="none"
            stroke="currentColor"
            strokeWidth=".55"
          />
          <circle cx="30" cy="30" r="1.2" fill="currentColor" />
          <circle cx="0" cy="0" r="1.2" fill="currentColor" />
          <circle cx="60" cy="60" r="1.2" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="120" height="120" fill="url(#siham-damask)" />
    </svg>
  )
}
