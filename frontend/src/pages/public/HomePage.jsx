import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  QrCode,
  Banknote,
  ArrowRight,
  Package,
  Truck,
  Cpu,
  Shirt,
  Lamp,
  Watch,
  BookOpen,
  Sparkles,
} from 'lucide-react'
import { productService } from '../../services/productService.js'
import { ProductCard } from '../../components/products/ProductCard.jsx'
import { ProductGridSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { ProductImage } from '../../components/common/ProductImage.jsx'
import { formatInrFromPaise } from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const CATEGORY_ICONS = {
  electronics: Cpu,
  fashion: Shirt,
  'home-kitchen': Lamp,
  accessories: Watch,
  books: BookOpen,
  'personal-care': Sparkles,
}

export function HomePage() {
  useDocumentTitle('Discover. Shop. Receive.')
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trackingQuery, setTrackingQuery] = useState('')

  const loadStorefront = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [cats, prodResult] = await Promise.all([
        productService.getCategories(),
        productService.getProducts({ sort: 'newest', limit: 8, page: 1 }),
      ])
      setCategories(cats)
      setProducts(prodResult.items)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStorefront()
  }, [loadStorefront])

  function handleQuickTrack(e) {
    e.preventDefault()
    const trimmed = trackingQuery.trim()
    if (!trimmed) {
      navigate('/track')
      return
    }
    navigate(`/track?id=${encodeURIComponent(trimmed)}`)
  }

  const spotlightProduct = products[0] || null

  return (
    <div>
      {/* Compact Restrained Commercial Hero Banner */}
      <section className="bg-surface border-b border-border">
        <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-stretch bg-surface-subtle border border-border rounded-lg overflow-hidden">
            <div className="lg:col-span-7 p-xl lg:p-2xl flex flex-col justify-between gap-lg">
              <div className="flex flex-col gap-md">
                <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                  Shopsted · Discover. Shop. Receive.
                </span>
                <h1 className="font-headline text-display-md-mobile lg:text-display-md text-text-primary text-balance">
                  Single-vendor retail with transparent warehouse-to-doorstep tracking.
                </h1>
                <p className="font-body text-body-md text-text-secondary max-w-xl">
                  Browse verified inventory, check out with Cash on Delivery, and follow every shipment milestone with a dedicated Shopsted tracking ID.
                </p>
              </div>

              <div className="flex flex-col gap-md">
                <div className="flex flex-wrap items-center gap-md">
                  <Link
                    to="/products"
                    className="inline-flex items-center justify-center gap-sm h-10 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-lg transition-colors duration-state-change"
                  >
                    <span>Browse catalogue</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/track"
                    className="inline-flex items-center justify-center gap-sm h-10 px-lg rounded-md bg-surface text-text-primary border border-border hover:bg-surface-subtle font-label text-label-lg transition-colors duration-state-change"
                  >
                    <Truck className="w-4 h-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                    <span>Track an order</span>
                  </Link>
                </div>

                {/* Inline Quick Tracking Input */}
                <form onSubmit={handleQuickTrack} className="flex flex-col sm:flex-row gap-sm max-w-md pt-xs">
                  <input
                    type="text"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                    placeholder="Enter tracking ID (e.g. SHP-TRK-...)"
                    aria-label="Tracking ID quick lookup"
                    className="flex-1 h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="submit"
                    className="h-9 px-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm whitespace-nowrap transition-colors duration-state-change"
                  >
                    Track ID
                  </button>
                </form>
              </div>
            </div>

            {/* Right Commercial Spotlight Panel */}
            <div className="lg:col-span-5 bg-surface border-t lg:border-t-0 lg:border-l border-border p-xl flex flex-col justify-between gap-md">
              {spotlightProduct ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-text-muted uppercase tracking-wider">
                      Catalogue spotlight
                    </span>
                    <span className="font-mono text-mono-sm text-text-muted">
                      {spotlightProduct.sku}
                    </span>
                  </div>
                  <Link
                    to={`/products/${encodeURIComponent(spotlightProduct.slug)}`}
                    className="aspect-[4/3] bg-surface-subtle border border-border rounded-md overflow-hidden"
                  >
                    <ProductImage
                      src={spotlightProduct.imageUrl}
                      alt={spotlightProduct.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex items-end justify-between gap-md">
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-text-muted">
                        {spotlightProduct.categoryName || 'Demonstration Catalogue'}
                      </p>
                      <Link
                        to={`/products/${encodeURIComponent(spotlightProduct.slug)}`}
                        className="font-headline text-headline-sm text-text-primary hover:text-accent line-clamp-1"
                      >
                        {spotlightProduct.name}
                      </Link>
                    </div>
                    <span className="font-headline text-headline-md text-text-primary tabular-nums shrink-0">
                      {formatInrFromPaise(spotlightProduct.pricePaise)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="h-full min-h-[220px] flex flex-col justify-between gap-md">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-text-muted uppercase tracking-wider">
                      Fulfilment workflow
                    </span>
                    <span className="font-mono text-mono-sm text-accent">SHP-TRK</span>
                  </div>
                  <div className="flex flex-col gap-sm">
                    <div className="p-md rounded-md border border-border bg-surface-subtle flex items-center justify-between">
                      <span className="font-label text-label-sm text-text-primary">1. Order placed &amp; reserved</span>
                      <span className="font-mono text-mono-sm text-text-muted">COD</span>
                    </div>
                    <div className="p-md rounded-md border border-border bg-surface-subtle flex items-center justify-between">
                      <span className="font-label text-label-sm text-text-primary">2. Warehouse packed &amp; dispatched</span>
                      <span className="font-mono text-mono-sm text-text-muted">SHP-ORD</span>
                    </div>
                    <div className="p-md rounded-md border border-border bg-accent-light flex items-center justify-between">
                      <span className="font-label text-label-sm text-on-accent-light">3. Delivered &amp; COD settled</span>
                      <span className="font-mono text-mono-sm text-on-accent-light">8 stages</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Fulfilment Principles Strip */}
      <section className="bg-background border-b border-border">
        <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-md grid grid-cols-1 md:grid-cols-3 gap-lg">
          <div className="flex items-center gap-md">
            <ShieldCheck className="w-5 h-5 text-text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="font-label text-label-md text-text-primary">Single-vendor fulfilment</p>
              <p className="font-body text-body-sm text-text-secondary">
                Direct inventory allocation from verified Shopsted warehouses
              </p>
            </div>
          </div>
          <div className="flex items-center gap-md">
            <QrCode className="w-5 h-5 text-text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="font-label text-label-md text-text-primary">8-stage tracking lifecycle</p>
              <p className="font-body text-body-sm text-text-secondary">
                Audited status milestones from order placement to doorstep delivery
              </p>
            </div>
          </div>
          <div className="flex items-center gap-md">
            <Banknote className="w-5 h-5 text-text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="font-label text-label-md text-text-primary">Cash on Delivery</p>
              <p className="font-body text-body-sm text-text-secondary">
                Authoritative server pricing with explicit COD delivery confirmation
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Error Recovery Banner */}
      {error && (
        <section className="max-w-[1360px] mx-auto px-lg lg:px-xl pt-xl">
          <AlertBanner
            variant="error"
            title="Unable to load live catalogue"
            message={error.message}
            actionLabel="Retry"
            onAction={loadStorefront}
          />
        </section>
      )}

      {/* Categories Grid */}
      <section className="max-w-[1360px] mx-auto px-lg lg:px-xl pt-2xl pb-xl">
        <div className="flex items-center justify-between mb-lg">
          <h2 className="font-headline text-headline-md text-text-primary">Shop by category</h2>
          <Link to="/products" className="font-label text-label-md text-accent hover:underline">
            View full catalogue
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-md">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 bg-surface border border-border rounded-lg p-lg animate-pulse"
              />
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-md">
            {categories.map((cat) => {
              const CatIcon = CATEGORY_ICONS[cat.slug] || Package
              return (
                <Link
                  key={cat.id || cat.slug}
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-sm hover:border-primary transition-colors duration-state-change"
                >
                  <div className="w-9 h-9 rounded-md bg-surface-subtle border border-border flex items-center justify-center">
                    <CatIcon className="w-[18px] h-[18px] text-text-primary" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-headline text-headline-sm text-text-primary line-clamp-1">
                      {cat.name}
                    </h3>
                    <p className="font-body text-body-sm text-text-muted">Browse items</p>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          !error && (
            <EmptyState
              title="No active categories available"
              description="Categories will appear here once added by an administrator."
              actionLabel="Browse all products"
              actionTo="/products"
            />
          )
        )}
      </section>

      {/* Catalogue Products */}
      <section className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
        <div className="flex items-center justify-between mb-lg">
          <div>
            <h2 className="font-headline text-headline-md text-text-primary">Catalogue</h2>
            <p className="font-body text-body-sm text-text-secondary">
              Available items with live warehouse stock verification
            </p>
          </div>
          <Link to="/products" className="font-label text-label-md text-text-primary hover:text-accent">
            Browse all
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg items-stretch">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          !error && (
            <EmptyState
              title="No products published yet"
              description="Products created in the Shopsted admin catalogue will appear here."
              actionLabel="Track an existing shipment"
              actionTo="/track"
            />
          )
        )}
      </section>
    </div>
  )
}
