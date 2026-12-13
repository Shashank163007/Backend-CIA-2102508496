import { useState } from 'react'
import { Package } from 'lucide-react'

export function ProductImage({ src, alt, className = 'w-full h-full object-cover' }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-surface-subtle text-text-muted p-md text-center"
        aria-label={alt || 'Product image'}
      >
        <Package className="w-8 h-8 mb-xs opacity-60" strokeWidth={1.5} aria-hidden="true" />
        <span className="font-label text-label-sm text-text-muted line-clamp-1">
          {alt || 'No image'}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
