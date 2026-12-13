import { Link } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'

export function EmptyState({
  icon = PackageOpen,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) {
  const IconComp = icon
  return (
    <div className="bg-surface border border-border rounded-lg p-2xl flex flex-col items-center text-center gap-md">
      <div className="w-11 h-11 rounded-md bg-surface-subtle border border-border flex items-center justify-center text-text-secondary">
        <IconComp className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <div className="max-w-md flex flex-col gap-xs">
        <h3 className="font-headline text-headline-sm text-text-primary">{title}</h3>
        {description && <p className="font-body text-body-sm text-text-secondary">{description}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center justify-center transition-colors duration-state-change"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center justify-center transition-colors duration-state-change"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
