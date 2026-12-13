export function ProductGridSkeleton({ count = 4, colsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' }) {
  return (
    <div className={`grid ${colsClass} gap-lg`} aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface border border-border rounded-lg overflow-hidden animate-pulse"
        >
          <div className="aspect-square bg-surface-subtle border-b border-border" />
          <div className="p-lg flex flex-col gap-sm">
            <div className="h-3 w-24 bg-surface-subtle rounded" />
            <div className="h-4 w-full bg-surface-subtle rounded" />
            <div className="h-4 w-2/3 bg-surface-subtle rounded" />
            <div className="h-5 w-20 bg-surface-subtle rounded mt-xs" />
            <div className="h-9 w-full bg-surface-subtle rounded mt-sm" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="bg-surface border border-border rounded-lg p-lg animate-pulse" aria-busy="true">
      <div className="flex flex-col gap-md">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-md" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, colIdx) => (
              <div key={colIdx} className="h-4 bg-surface-subtle rounded" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-lg animate-pulse" aria-busy="true">
      <div className="h-8 w-64 bg-surface-subtle rounded" />
      <div className="h-32 w-full bg-surface border border-border rounded-lg" />
      <div className="h-64 w-full bg-surface border border-border rounded-lg" />
    </div>
  )
}
