import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'

const STYLES = {
  error: {
    container: 'bg-error-bg border-border text-on-error-bg',
    icon: XCircle,
  },
  warning: {
    container: 'bg-warning-bg border-border text-on-warning-bg',
    icon: AlertTriangle,
  },
  info: {
    container: 'bg-info-bg border-border text-on-info-bg',
    icon: Info,
  },
  success: {
    container: 'bg-success-bg border-border text-on-success-bg',
    icon: CheckCircle2,
  },
}

export function AlertBanner({
  variant = 'error',
  title,
  message,
  actionLabel,
  onAction,
  className = '',
}) {
  const style = STYLES[variant] || STYLES.error
  const Icon = style.icon

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`border rounded-lg p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md ${style.container} ${className}`}
    >
      <div className="flex items-start gap-sm">
        <Icon className="w-5 h-5 mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          {title && <p className="font-label text-label-md">{title}</p>}
          {message && <p className="font-body text-body-sm opacity-95">{message}</p>}
        </div>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="h-8 px-md rounded-md bg-surface text-text-primary border border-border hover:bg-surface-subtle font-label text-label-sm shrink-0 self-start sm:self-center transition-colors duration-state-change"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
