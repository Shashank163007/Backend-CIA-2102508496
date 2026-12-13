import { useCallback, useMemo, useState } from 'react'
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react'
import { ToastContext } from './contexts.js'

const VARIANT_STYLES = {
  success: {
    border: 'border-l-4 border-l-success',
    icon: CheckCircle2,
    iconClass: 'text-success',
  },
  error: {
    border: 'border-l-4 border-l-error',
    icon: XCircle,
    iconClass: 'text-error',
  },
  warning: {
    border: 'border-l-4 border-l-warning',
    icon: AlertTriangle,
    iconClass: 'text-warning',
  },
  info: {
    border: 'border-l-4 border-l-info',
    icon: Info,
    iconClass: 'text-info',
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const notify = useCallback(
    ({ title, message, variant = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }])
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration)
      }
      return id
    },
    [dismiss]
  )

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-lg right-lg z-50 flex flex-col gap-sm max-w-sm w-full pointer-events-none px-lg sm:px-0"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info
          const Icon = style.icon
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto bg-surface border border-border ${style.border} rounded-md p-md shadow-overlay flex items-start gap-sm`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconClass}`} strokeWidth={1.75} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                {toast.title && <p className="font-label text-label-md text-text-primary">{toast.title}</p>}
                {toast.message && <p className="font-body text-body-sm text-text-secondary mt-0.5">{toast.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-xs text-text-muted hover:text-text-primary rounded-sm"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
