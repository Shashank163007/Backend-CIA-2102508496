import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({ page = 1, limit = 20, total = 0, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  if (total <= limit) return null

  const start = (page - 1) * limit + 1
  const end = Math.min(total, page * limit)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-md pt-md border-t border-border">
      <p className="font-body text-body-sm text-text-secondary tabular-nums">
        Showing {start}–{end} of {total}
      </p>
      <div className="flex items-center gap-xs">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-8 px-sm rounded-md border border-border bg-surface hover:bg-surface-subtle disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-xs font-label text-label-sm text-text-primary"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Previous</span>
        </button>
        <span className="px-sm font-mono text-mono-sm text-text-secondary tabular-nums">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-8 px-sm rounded-md border border-border bg-surface hover:bg-surface-subtle disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-xs font-label text-label-sm text-text-primary"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}
