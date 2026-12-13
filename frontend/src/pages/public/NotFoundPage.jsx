import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function NotFoundPage() {
  useDocumentTitle('404 — Page Not Found')

  return (
    <div className="max-w-lg mx-auto px-lg py-3xl">
      <div className="bg-surface border border-border rounded-lg p-2xl flex flex-col items-center text-center gap-md">
        <div className="w-12 h-12 rounded-md bg-surface-subtle border border-border flex items-center justify-center text-text-secondary">
          <FileQuestion className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <span className="font-mono text-mono-sm text-text-muted">HTTP 404</span>
        <h1 className="font-headline text-headline-lg text-text-primary">Page not found</h1>
        <p className="font-body text-body-md text-text-secondary">
          The page you requested does not exist or may have moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-sm pt-sm">
          <Link
            to="/"
            className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center"
          >
            Storefront home
          </Link>
          <Link
            to="/track"
            className="h-9 px-lg rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-md text-text-primary inline-flex items-center"
          >
            Track a shipment
          </Link>
        </div>
      </div>
    </div>
  )
}
