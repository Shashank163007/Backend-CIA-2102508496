import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, CheckCircle2, XCircle, AlertTriangle, ShoppingCart, Truck } from 'lucide-react'
import { productService } from '../../services/productService.js'
import { ProductImage } from '../../components/common/ProductImage.jsx'
import { ProductCard } from '../../components/products/ProductCard.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { formatInrFromPaise, discountPercent } from '../../utils/formatters.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin } = useAuth()
  const { addItem } = useCart()
  const { notify } = useToast()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyAction, setBusyAction] = useState(null)

  useDocumentTitle(product?.name || 'Product Details')

  const loadProduct = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSelectedImageIdx(0)
    setQuantity(1)
    try {
      const data = await productService.getProductBySlug(slug)
      setProduct(data)
      if (data?.categoryId) {
        Promise.all([productService.getCategories(), productService.getProducts({ limit: 12 })])
          .then(([cats, res]) => {
            const matchedCat = cats.find((c) => c.id === data.categoryId)
            if (matchedCat) {
              setProduct((prev) => (prev ? { ...prev, categorySlug: matchedCat.slug } : prev))
            }
            setRelated(
              res.items
                .filter((p) => p.categoryId === data.categoryId && p.slug !== data.slug)
                .slice(0, 4)
            )
          })
          .catch(() => setRelated([]))
      } else {
        setRelated([])
      }
    } catch (err) {
      setError(err)
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  if (loading) {
    return (
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
        <PageSkeleton />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-lg py-2xl flex flex-col gap-md">
        <AlertBanner
          variant="error"
          title={error?.status === 404 ? 'Product not found' : 'Unable to load product'}
          message={error?.message || 'This product may be unavailable or removed from the active catalogue.'}
          actionLabel="Retry"
          onAction={loadProduct}
        />
        <Link
          to="/products"
          className="font-label text-label-md text-accent hover:underline self-start"
        >
          Return to product catalogue
        </Link>
      </div>
    )
  }

  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [{ id: 'primary', url: product.imageUrl, altText: product.name }]
        : []

  const activeImage = images[selectedImageIdx] || null
  const available = Number(product.availableQuantity ?? 0)
  const inStock = available > 0
  const lowStock = available > 0 && available <= 5
  const discount = discountPercent(product.pricePaise, product.originalPricePaise)
  const specs =
    product.specifications && typeof product.specifications === 'object'
      ? Object.entries(product.specifications)
      : []

  async function handleAdd(goToCart = false) {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/products/${product.slug}` } } })
      return
    }
    if (isAdmin) {
      notify({
        title: 'Admin session active',
        message: 'Switch to a customer account to add items to a cart.',
        variant: 'info',
      })
      return
    }
    setBusyAction(goToCart ? 'buy' : 'cart')
    try {
      await addItem(product.id, quantity)
      if (goToCart) {
        navigate('/checkout')
      } else {
        notify({
          title: 'Added to cart',
          message: `${quantity} × ${product.name}`,
          variant: 'success',
        })
      }
    } catch (err) {
      notify({
        title: 'Could not update cart',
        message: err.message,
        variant: 'error',
      })
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div className="max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-xs font-body text-body-sm text-text-muted mb-xl">
        <Link to="/" className="hover:text-text-primary">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        {product.categorySlug ? (
          <>
            <Link
              to={`/products?category=${encodeURIComponent(product.categorySlug)}`}
              className="hover:text-text-primary"
            >
              {product.categoryName || product.categorySlug}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </>
        ) : null}
        <span className="text-text-primary line-clamp-1">{product.name}</span>
      </nav>

      {/* Gallery + Purchase Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl items-start mb-3xl">
        <div className="lg:col-span-6 flex flex-col gap-md">
          <div className="aspect-square bg-surface border border-border rounded-lg overflow-hidden">
            <ProductImage
              src={activeImage?.url}
              alt={activeImage?.altText || product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-md">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`View product image ${idx + 1}`}
                  className={`aspect-square rounded-md bg-surface overflow-hidden border-2 transition-colors duration-state-change ${
                    idx === selectedImageIdx ? 'border-primary' : 'border-border hover:border-border-strong'
                  }`}
                >
                  <ProductImage
                    src={img.url}
                    alt={img.altText || `${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col gap-lg bg-surface border border-border rounded-lg p-xl">
          <div className="flex flex-col gap-xs border-b border-border pb-lg">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <span className="font-label text-label-sm text-text-muted">
                {[product.categoryName, product.brand].filter(Boolean).join(' · ') || 'Shopsted Catalogue'}
              </span>
              <span className="font-mono text-mono-sm text-text-muted">SKU: {product.sku}</span>
            </div>
            <h1 className="font-headline text-headline-lg text-text-primary text-balance">
              {product.name}
            </h1>
            <div className="flex items-center gap-sm mt-xs">
              {!inStock ? (
                <span className="inline-flex items-center gap-xs px-sm py-xs rounded-md bg-error-bg text-on-error-bg border border-border font-label text-label-sm">
                  <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Out of stock</span>
                </span>
              ) : lowStock ? (
                <span className="inline-flex items-center gap-xs px-sm py-xs rounded-md bg-warning-bg text-on-warning-bg border border-border font-label text-label-sm tabular-nums">
                  <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Low stock ({available} left)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-xs px-sm py-xs rounded-md bg-success-bg text-on-success-bg border border-border font-label text-label-sm tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>In stock ({available} units)</span>
                </span>
              )}
            </div>
          </div>

          {/* Pricing */}
          <div className="flex flex-wrap items-baseline gap-md">
            <span className="font-headline text-display-md text-text-primary tabular-nums">
              {formatInrFromPaise(product.pricePaise)}
            </span>
            {product.originalPricePaise && product.originalPricePaise > product.pricePaise && (
              <span className="font-body text-body-lg text-text-muted line-through tabular-nums">
                {formatInrFromPaise(product.originalPricePaise)}
              </span>
            )}
            {discount > 0 && (
              <span className="font-label text-label-sm text-on-accent-light bg-accent-light px-sm py-xs rounded-md">
                {discount}% off
              </span>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-col gap-md">
            <div className="flex items-center gap-md">
              <span className="font-label text-label-md text-text-primary">Quantity</span>
              <div className="inline-flex items-center border border-border rounded-md bg-surface">
                <button
                  type="button"
                  disabled={!inStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center text-text-secondary hover:bg-surface-subtle disabled:opacity-40"
                >
                  -
                </button>
                <span className="w-10 text-center font-mono text-mono-md text-text-primary tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={!inStock || quantity >= available}
                  onClick={() => setQuantity((q) => Math.min(available, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center text-text-secondary hover:bg-surface-subtle disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <button
                type="button"
                disabled={!inStock || busyAction !== null || isAdmin}
                onClick={() => handleAdd(false)}
                className="h-11 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:bg-surface-subtle disabled:text-text-muted disabled:border disabled:border-border flex items-center justify-center gap-sm font-label text-label-lg transition-colors duration-state-change"
              >
                <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                <span>{busyAction === 'cart' ? 'Adding...' : 'Add to cart'}</span>
              </button>

              <button
                type="button"
                disabled={!inStock || busyAction !== null || isAdmin}
                onClick={() => handleAdd(true)}
                className="h-11 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover disabled:bg-surface-subtle disabled:text-text-muted disabled:border disabled:border-border flex items-center justify-center gap-sm font-label text-label-lg transition-colors duration-state-change"
              >
                <span>{busyAction === 'buy' ? 'Proceeding...' : 'Buy now'}</span>
              </button>
            </div>
          </div>

          {/* Fulfilment Details */}
          <div className="bg-surface-subtle border border-border rounded-lg p-lg flex items-start gap-sm">
            <Truck className="w-[18px] h-[18px] text-accent mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-text-primary">
                Cash on Delivery · Integrated Shipment Tracking
              </span>
              <span className="font-body text-body-sm text-text-secondary">
                Standard (₹49, est. 5 days) and Express (₹99, est. 2 days) shipping options calculated at checkout.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-2xl mb-3xl">
        <div className="lg:col-span-6 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
          <h2 className="font-headline text-headline-md text-text-primary">Product description</h2>
          <p className="font-body text-body-md text-text-secondary whitespace-pre-line">
            {product.description}
          </p>
        </div>

        <div className="lg:col-span-6 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
          <h2 className="font-headline text-headline-md text-text-primary">Specifications</h2>
          {specs.length > 0 ? (
            <div className="divide-y divide-border border-t border-b border-border">
              {specs.map(([key, val]) => (
                <div key={key} className="py-sm flex justify-between gap-md">
                  <span className="font-label text-label-md text-text-secondary capitalize">
                    {key.replaceAll('_', ' ')}
                  </span>
                  <span className="font-body text-body-md text-text-primary text-right">
                    {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-sm text-text-muted">
              No additional specifications provided for this item.
            </p>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="font-headline text-headline-md text-text-primary mb-lg">Related products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
