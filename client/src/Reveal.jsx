import useReveal from './useReveal.js'

/**
 * Lightweight wrapper that fades/slides its content in on scroll.
 *
 * Use `as` to keep the underlying markup semantic (section, div, li…).
 * Pass `delay` for a gentle stagger between siblings.
 */
export default function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  children,
  ...rest
}) {
  const ref = useReveal({ delay })

  return (
    <Tag ref={ref} className={`reveal ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  )
}
