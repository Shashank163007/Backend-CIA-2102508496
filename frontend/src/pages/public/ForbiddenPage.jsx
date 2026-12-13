import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function ForbiddenPage({
  title = 'Access denied',
  description = 'Your account role does not have permission to view this page.',
  onSignOut = null,
}) {
  useDocumentTitle('403 — Access Denied')
  const { isAdmin, isCustomer } = useAuth()

  return (
    <div className="max-w-lg mx-auto px-lg py-3xl">
      <div className="bg-surface border border-border rounded-lg p-2xl flex flex-col items-center text-center gap-md">
        <div className="w-12 h-12 rounded-md bg-error-bg border border-border flex items-center justify-center text-error">
          <ShieldAlert className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <span className="font-mono text-mono-sm text-text-muted">HTTP 403</span>
        <h1 className="font-headline text-headline-lg text-text-primary">{title}</h1>
        <p className="font-body text-body-md text-text-secondary">{description}</p>
        <div className="flex flex-wrap items-center justify-center gap-sm pt-sm">
          {isAdmin && (
            <Link
              to="/admin"
              className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center"
            >
              Go to Admin Console
            </Link>
          )}
          {isCustomer && (
            <Link
              to="/account"
              className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center"
            >
              Go to Account
            </Link>
          )}
          <Link
            to="/"
            className="h-9 px-lg rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-md text-text-primary inline-flex items-center"
          >
            Back to storefront
          </Link>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="h-9 px-lg rounded-md border border-border bg-surface hover:bg-error-bg font-label text-label-md text-error"
            >
              Sign out
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
