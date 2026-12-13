import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import { ProductImage } from '../common/ProductImage.jsx'
import { formatInrFromPaise, discountPercent } from '../../utils/formatters.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'

export function ProductCard({ product }) {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin } = useAuth()
  const { addItem } = useCart()
  const { notify } = useToast()
  const [adding, setAdding] = useState(false)

  const available = Number(product.availableQuantity ?? 0)
  const inStock = available > 0
  const lowStock = available > 0 && available <= 5
  const discount = discountPercent(product.pricePaise, product.originalPricePaise)

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/products/${product.slug}` } } })
      return
    }
    if (isAdmin) {
      notify({
        title: 'Admin session active',
        message: 'Switch to a customer account to place retail orders.',
        variant: 'info',
      })
      return
    }
    setAdding(true)
    try {
      await addItem(product.id, 1)
      notify({
        title: 'Added to cart',
        message: product.name,
        variant: 'success',
      })
    } catch (err) {
      notify({
        title: 'Could not add item',
        message: err.message,
        variant: 'error',
      })
    } finally {
      setAdding(false)
    }
  }

  return (
    <article className="bg-surface border border-border rounded-lg overflow-hidden flex flex-col justify-between hover:border-border-strong transition-colors duration-state-change">
      <div>
        <Link
          to={`/products/${encodeURIComponent(product.slug)}`}
          className="block aspect-square bg-surface-subtle border-b border-border relative overflow-hidden"
        >
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          {discount > 0 && (
            <span className="absolute top-sm left-sm px-sm py-0.5 rounded-md bg-accent text-on-accent font-label text-label-sm">
              {discount}% off
            </span>
          )}
        </Link>

        <div className="p-lg flex flex-col gap-xs">
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-sm text-text-muted truncate">
              {[product.categoryName, product.brand].filter(Boolean).join(' · ') || product.sku}
            </span>
          </div>

          <Link
            to={`/products/${encodeURIComponent(product.slug)}`}
            className="font-headline text-headline-sm text-text-primary line-clamp-2 hover:text-accent transition-colors duration-state-change"
          >
            {product.name}
          </Link>

          <div className="flex items-baseline gap-sm mt-xs">
            <span className="font-headline text-headline-sm text-text-primary tabular-nums">
              {formatInrFromPaise(product.pricePaise)}
            </span>
            {product.originalPricePaise && product.originalPricePaise > product.pricePaise && (
              <span className="font-body text-body-sm text-text-muted line-through tabular-nums">
                {formatInrFromPaise(product.originalPricePaise)}
              </span>
            )}
          </div>

          {!inStock ? (
            <span className="font-label text-label-sm text-error">Out of stock</span>
          ) : lowStock ? (
            <span className="font-label text-label-sm text-warning tabular-nums">
              Low stock · {available} left
            </span>
          ) : (
            <span className="font-label text-label-sm text-success tabular-nums">
              In stock ({available} available)
            </span>
          )}
        </div>
      </div>

      <footer className="px-lg pb-lg">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding || isAdmin}
          className="w-full h-9 rounded-md bg-primary text-on-primary hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-text-muted disabled:border disabled:border-border font-label text-label-md inline-flex items-center justify-center gap-xs transition-colors duration-state-change"
        >
          <ShoppingCart className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{adding ? 'Adding...' : !inStock ? 'Unavailable' : 'Add to cart'}</span>
        </button>
      </footer>
    </article>
  )
}
