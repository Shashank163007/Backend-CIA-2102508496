import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { productService } from '../../services/productService.js'
import { ProductCard } from '../../components/products/ProductCard.jsx'
import { ProductGridSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A to Z' },
]

export function CataloguePage() {
  useDocumentTitle('Product Catalogue')
  const [searchParams, setSearchParams] = useSearchParams()

  const q = searchParams.get('q') || ''
  const category = searchParams.get('category') || ''
  const minPriceRupees = searchParams.get('minPrice') || ''
  const maxPriceRupees = searchParams.get('maxPrice') || ''
  const sort = searchParams.get('sort') || 'newest'
  const inStock = searchParams.get('inStock') === 'true'
  const page = Math.max(1, Number(searchParams.get('page') || 1))

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 12, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [minDraft, setMinDraft] = useState(minPriceRupees)
  const [maxDraft, setMaxDraft] = useState(maxPriceRupees)

  useEffect(() => {
    setMinDraft(minPriceRupees)
    setMaxDraft(maxPriceRupees)
  }, [minPriceRupees, maxPriceRupees])

  useEffect(() => {
    productService
      .getCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  const fetchCatalogue = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        limit: 12,
        sort,
      }
      if (q) params.q = q
      if (category) params.category = category
      if (minPriceRupees && !Number.isNaN(Number(minPriceRupees))) {
        params.minPrice = Math.round(Number(minPriceRupees) * 100)
      }
      if (maxPriceRupees && !Number.isNaN(Number(maxPriceRupees))) {
        params.maxPrice = Math.round(Number(maxPriceRupees) * 100)
      }
      if (inStock) params.inStock = 'true'

      const result = await productService.getProducts(params)
      setProducts(result.items)
      setMeta(result.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [q, category, minPriceRupees, maxPriceRupees, sort, inStock, page])

  useEffect(() => {
    fetchCatalogue()
  }, [fetchCatalogue])

  function updateFilters(updates) {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '' || value === false) {
        next.delete(key)
      } else {
        next.set(key, String(value))
      }
    })
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.delete('page')
    }
    setSearchParams(next)
  }

  function applyPriceRange(e) {
    e.preventDefault()
    updateFilters({
      minPrice: minDraft.trim() || null,
      maxPrice: maxDraft.trim() || null,
    })
    setMobileFiltersOpen(false)
  }

  function clearAllFilters() {
    setSearchParams({})
    setMobileFiltersOpen(false)
  }

  const activeCategoryObj = categories.find((c) => c.slug === category)
  const hasFilters = Boolean(q || category || minPriceRupees || maxPriceRupees || inStock)

  const filterPanel = (
    <div className="flex flex-col gap-lg">
      <div className="flex items-center justify-between border-b border-border pb-md">
        <h2 className="font-headline text-headline-sm text-text-primary">Filters</h2>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-label text-label-sm text-accent hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-col gap-sm border-b border-border pb-lg">
        <h3 className="font-label text-label-md text-text-primary">Category</h3>
        <label className="flex items-center gap-sm cursor-pointer">
          <input
            type="radio"
            name="category-filter"
            checked={!category}
            onChange={() => updateFilters({ category: '' })}
            className="border-border-strong text-accent focus:ring-accent"
          />
          <span className="font-body text-body-sm text-text-primary">All categories</span>
        </label>
        {categories.map((cat) => (
          <label key={cat.id || cat.slug} className="flex items-center gap-sm cursor-pointer">
            <input
              type="radio"
              name="category-filter"
              checked={category === cat.slug}
              onChange={() => updateFilters({ category: cat.slug })}
              className="border-border-strong text-accent focus:ring-accent"
            />
            <span className="font-body text-body-sm text-text-secondary">{cat.name}</span>
          </label>
        ))}
      </div>

      {/* Price Range */}
      <form onSubmit={applyPriceRange} className="flex flex-col gap-sm border-b border-border pb-lg">
        <h3 className="font-label text-label-md text-text-primary">Price Range (INR)</h3>
        <div className="grid grid-cols-2 gap-sm">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minDraft}
            onChange={(e) => setMinDraft(e.target.value)}
            aria-label="Minimum price in INR"
            className="h-9 px-sm rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxDraft}
            onChange={(e) => setMaxDraft(e.target.value)}
            aria-label="Maximum price in INR"
            className="h-9 px-sm rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <button
          type="submit"
          className="h-8 rounded-md border border-border bg-surface-subtle hover:bg-surface font-label text-label-sm text-text-primary transition-colors duration-state-change"
        >
          Apply price
        </button>
        <div className="flex flex-col gap-xs pt-xs">
          {[
            { label: 'Any price', min: '', max: '' },
            { label: 'Under ₹500', min: '', max: '500' },
            { label: '₹500 – ₹1,500', min: '500', max: '1500' },
            { label: 'Above ₹1,500', min: '1500', max: '' },
          ].map((preset) => {
            const active = minPriceRupees === preset.min && maxPriceRupees === preset.max
            return (
              <label key={preset.label} className="flex items-center gap-sm cursor-pointer">
                <input
                  type="radio"
                  name="price-preset"
                  checked={active}
                  onChange={() => {
                    updateFilters({ minPrice: preset.min, maxPrice: preset.max })
                    setMobileFiltersOpen(false)
                  }}
                  className="border-border-strong text-accent focus:ring-accent"
                />
                <span className="font-body text-body-sm text-text-secondary">{preset.label}</span>
              </label>
            )
          })}
        </div>
      </form>

      {/* Availability */}
      <div className="flex flex-col gap-sm">
        <h3 className="font-label text-label-md text-text-primary">Availability</h3>
        <label className="flex items-center gap-sm cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateFilters({ inStock: e.target.checked })}
            className="rounded border-border-strong text-accent focus:ring-accent"
          />
          <span className="font-body text-body-sm text-text-primary">In stock only</span>
        </label>
      </div>
    </div>
  )

  return (
    <div className="max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
      {/* Breadcrumb & Heading */}
      <div className="flex flex-col gap-sm pb-lg border-b border-border mb-xl">
        <nav aria-label="Breadcrumb" className="flex items-center gap-xs font-body text-body-sm text-text-muted">
          <Link to="/" className="hover:text-text-primary">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <Link to="/products" className="hover:text-text-primary">
            Catalogue
          </Link>
          {activeCategoryObj && (
            <>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-text-primary">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div>
            <h1 className="font-headline text-headline-lg text-text-primary">
              {activeCategoryObj ? activeCategoryObj.name : 'All Products'}
              {q ? ` — "${q}"` : ''}
            </h1>
            <p className="font-body text-body-sm text-text-secondary tabular-nums">
              {loading ? 'Loading products...' : `Showing ${products.length} of ${meta.total || products.length} products`}
            </p>
          </div>

          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-xs h-9 px-md rounded-md border border-border bg-surface font-label text-label-md text-text-primary"
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Filters</span>
            </button>

            <label className="flex items-center gap-sm">
              <span className="font-label text-label-sm text-text-secondary whitespace-nowrap">
                Sort by
              </span>
              <select
                value={sort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-primary/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-surface border-r border-border p-lg overflow-y-auto">
            <div className="flex justify-end mb-sm">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-xs rounded-md text-text-muted hover:text-text-primary"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
            {filterPanel}
          </aside>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-surface border border-border rounded-lg p-lg">
          {filterPanel}
        </aside>

        <section className="lg:col-span-9 flex flex-col gap-xl min-w-0">
          {hasFilters && (
            <div className="flex flex-wrap items-center gap-sm">
              <span className="font-label text-label-sm text-text-muted">Active filters:</span>
              {category && (
                <span className="inline-flex items-center gap-xs h-7 px-sm rounded-md bg-accent-light text-on-accent-light border border-border font-label text-label-sm">
                  <span>{activeCategoryObj?.name || category}</span>
                  <button
                    type="button"
                    onClick={() => updateFilters({ category: '' })}
                    aria-label="Remove category filter"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </span>
              )}
              {q && (
                <span className="inline-flex items-center gap-xs h-7 px-sm rounded-md bg-surface border border-border font-label text-label-sm text-text-primary">
                  <span>Query: {q}</span>
                  <button type="button" onClick={() => updateFilters({ q: '' })} aria-label="Clear search">
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </span>
              )}
              {(minPriceRupees || maxPriceRupees) && (
                <span className="inline-flex items-center gap-xs h-7 px-sm rounded-md bg-surface border border-border font-label text-label-sm text-text-primary tabular-nums">
                  <span>
                    ₹{minPriceRupees || '0'} – ₹{maxPriceRupees || '∞'}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateFilters({ minPrice: '', maxPrice: '' })}
                    aria-label="Clear price filter"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </span>
              )}
              {inStock && (
                <span className="inline-flex items-center gap-xs h-7 px-sm rounded-md bg-surface border border-border font-label text-label-sm text-text-primary">
                  <span>In stock only</span>
                  <button
                    type="button"
                    onClick={() => updateFilters({ inStock: false })}
                    aria-label="Remove stock filter"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </span>
              )}
            </div>
          )}

          {error && (
            <AlertBanner
              variant="error"
              title="Failed to load catalogue"
              message={error.message}
              actionLabel="Retry"
              onAction={fetchCatalogue}
            />
          )}

          {loading ? (
            <ProductGridSkeleton count={6} colsClass="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" />
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-lg items-stretch">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                page={meta.page || page}
                limit={meta.limit || 12}
                total={meta.total || products.length}
                onPageChange={(nextPage) => updateFilters({ page: nextPage })}
              />
            </>
          ) : (
            !error && (
              <EmptyState
                title="No matching products"
                description="Try clearing some filters or searching for another term."
                actionLabel={hasFilters ? 'Reset all filters' : 'Back to home'}
                onAction={hasFilters ? clearAllFilters : undefined}
                actionTo={!hasFilters ? '/' : undefined}
              />
            )
          )}
        </section>
      </div>
    </div>
  )
}
