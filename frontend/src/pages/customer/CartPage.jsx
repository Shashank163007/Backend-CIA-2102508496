import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { ProductImage } from '../../components/common/ProductImage.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { formatInrFromPaise } from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function CartPage() {
  useDocumentTitle('Shopping Cart')
  const navigate = useNavigate()
  const { items, subtotalPaise, loading, error, refreshCart, updateItem, removeItem } = useCart()
  const { notify } = useToast()
  const [busyItemId, setBusyItemId] = useState(null)

  const hasStockConflict = items.some((item) => {
    const available = Number(item.availableQuantity ?? 0)
    return available <= 0 || Number(item.quantity) > available
  })

  async function handleQuantityChange(item, nextQty) {
    if (nextQty < 1) return
    setBusyItemId(item.id)
    try {
      await updateItem(item.id, nextQty)
    } catch (err) {
      notify({
        title: 'Quantity update failed',
        message: err.message,
        variant: 'error',
      })
    } finally {
      setBusyItemId(null)
    }
  }

  async function handleRemove(item) {
    setBusyItemId(item.id)
    try {
      await removeItem(item.id)
      notify({ title: 'Removed from cart', message: item.name, variant: 'info' })
    } catch (err) {
      notify({ title: 'Remove failed', message: err.message, variant: 'error' })
    } finally {
      setBusyItemId(null)
    }
  }

  if (loading && items.length === 0) {
    return (
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
        <PageSkeleton />
      </div>
    )
  }

  return (
    <div className="max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md mb-xl pb-lg border-b border-border">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">Shopping cart</h1>
          <p className="font-body text-body-sm text-text-secondary">
            Review items and stock availability before proceeding to Cash on Delivery checkout.
          </p>
        </div>
        <Link
          to="/products"
          className="font-label text-label-md text-accent hover:underline self-start sm:self-center"
        >
          Continue shopping
        </Link>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          title="Could not load shopping cart"
          message={error.message}
          actionLabel="Retry"
          onAction={refreshCart}
          className="mb-xl"
        />
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add products from the Shopsted catalogue to place an order."
          actionLabel="Browse catalogue"
          actionTo="/products"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Items List */}
          <div className="lg:col-span-8 bg-surface border border-border rounded-lg divide-y divide-border">
            {items.map((item) => {
              const available = Number(item.availableQuantity ?? 0)
              const qty = Number(item.quantity || 1)
              const outOfStock = available <= 0
              const overLimit = qty > available
              const busy = busyItemId === item.id
              const lineTotal = Number(item.pricePaise || 0) * qty

              return (
                <div key={item.id} className="p-lg flex flex-col sm:flex-row gap-lg">
                  <div className="w-24 h-24 rounded-md bg-surface-subtle border border-border overflow-hidden shrink-0">
                    <ProductImage src={item.imageUrl} alt={item.name} />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-sm">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-sm">
                      <div>
                        {item.slug ? (
                          <Link
                            to={`/products/${encodeURIComponent(item.slug)}`}
                            className="font-headline text-headline-sm text-text-primary hover:text-accent"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <p className="font-headline text-headline-sm text-text-primary">{item.name}</p>
                        )}
                        {item.sku && (
                          <p className="font-mono text-mono-sm text-text-muted mt-0.5">SKU: {item.sku}</p>
                        )}
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <p className="font-headline text-headline-sm text-text-primary tabular-nums">
                          {formatInrFromPaise(lineTotal)}
                        </p>
                        <p className="font-body text-body-sm text-text-muted tabular-nums">
                          {formatInrFromPaise(item.pricePaise)} each
                        </p>
                      </div>
                    </div>

                    {(outOfStock || overLimit) && (
                      <p className="font-label text-label-sm text-error">
                        {outOfStock
                          ? 'Currently out of stock. Remove this item to continue.'
                          : `Only ${available} unit(s) available in warehouse stock. Reduce quantity to proceed.`}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-md pt-xs">
                      <div className="inline-flex items-center border border-border rounded-md bg-surface">
                        <button
                          type="button"
                          disabled={busy || qty <= 1}
                          onClick={() => handleQuantityChange(item, qty - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-text-secondary hover:bg-surface-subtle disabled:opacity-40"
                        >
                          -
                        </button>
                        <span className="w-10 text-center font-mono text-mono-sm text-text-primary tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={busy || qty >= available}
                          onClick={() => handleQuantityChange(item, qty + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-text-secondary hover:bg-surface-subtle disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemove(item)}
                        className="inline-flex items-center gap-xs text-text-secondary hover:text-error font-label text-label-sm disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              Order summary
            </h2>

            <div className="flex justify-between font-body text-body-md">
              <span className="text-text-secondary">
                Items subtotal ({items.reduce((s, i) => s + Number(i.quantity || 0), 0)})
              </span>
              <span className="font-headline text-headline-sm text-text-primary tabular-nums">
                {formatInrFromPaise(subtotalPaise)}
              </span>
            </div>

            <div className="flex justify-between font-body text-body-sm text-text-muted">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <p className="font-body text-body-sm text-text-secondary bg-surface-subtle border border-border rounded-md p-md">
              Final totals, delivery options, and stock reservation are verified by the Shopsted server when you confirm your order.
            </p>

            {hasStockConflict && (
              <AlertBanner
                variant="warning"
                title="Adjust unavailable items"
                message="Resolve stock conflicts above before proceeding to checkout."
              />
            )}

            <button
              type="button"
              disabled={hasStockConflict || items.length === 0}
              onClick={() => navigate('/checkout')}
              className="h-11 rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-text-muted disabled:border disabled:border-border font-label text-label-lg inline-flex items-center justify-center gap-sm transition-colors duration-state-change"
            >
              <span>Proceed to checkout</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
