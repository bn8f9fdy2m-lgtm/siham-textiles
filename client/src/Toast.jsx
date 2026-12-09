import { useShop } from './ShopContext.jsx'
import { CheckIcon, SparkleIcon } from './Icons.jsx'

export default function Toast() {
  const { toast, cartOpen } = useShop()
  // The bag drawer already confirms the action; a toast would cover its checkout button on mobile.
  if (!toast || cartOpen) return null

  return (
    <div className={`toast toast-${toast.type || 'success'}`} role="status" aria-live="polite">
      <span className="toast-icon">
        {toast.type === 'error' ? '!' : toast.type === 'info' ? <SparkleIcon /> : <CheckIcon />}
      </span>
      <span>{toast.message}</span>
    </div>
  )
}
