import { useEffect } from 'react'
import { X } from 'lucide-react'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, busy, onCancel])

  if (!open) return null

  const confirmClass =
    tone === 'error'
      ? 'bg-error text-on-error hover:opacity-90'
      : tone === 'accent'
        ? 'bg-accent text-on-accent hover:bg-accent-hover'
        : 'bg-primary text-on-primary hover:bg-primary-hover'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-lg bg-primary/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-surface border border-border rounded-lg shadow-overlay max-w-md w-full p-xl flex flex-col gap-lg">
        <div className="flex items-start justify-between gap-md">
          <div>
            <h2 id="confirm-dialog-title" className="font-headline text-headline-md text-text-primary">
              {title}
            </h2>
            {description && (
              <p className="font-body text-body-sm text-text-secondary mt-xs">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
            className="p-xs rounded-md text-text-muted hover:text-text-primary hover:bg-surface-subtle"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {children}

        <div className="flex items-center justify-end gap-sm pt-xs">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-9 px-lg rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-md text-text-primary transition-colors duration-state-change disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`h-9 px-lg rounded-md font-label text-label-md transition-colors duration-state-change disabled:opacity-50 ${confirmClass}`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
