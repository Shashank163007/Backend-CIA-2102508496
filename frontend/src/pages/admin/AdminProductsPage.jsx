import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { ProductImage } from '../../components/common/ProductImage.jsx'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { TableSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { formatInrFromPaise, slugify } from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminProductsPage() {
  useDocumentTitle('Admin — Products & Categories')
  const { notify } = useToast()

  const [categories, setCategories] = useState([])
  const [newCatName, setNewCatName] = useState('')
  const [newCatSlug, setNewCatSlug] = useState('')
  const [catBusy, setCatBusy] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [editCatName, setEditCatName] = useState('')
  const [editCatSlug, setEditCatSlug] = useState('')

  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0 })
  const [q, setQ] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadCategories = useCallback(async () => {
    try {
      const cats = await adminService.getCategories()
      setCategories(cats)
    } catch {
      // handled cleanly on products load if backend unreachable
    }
  }, [])

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminService.getProducts({
        q: q.trim() || undefined,
        category: categoryFilter || undefined,
        isActive: activeFilter || undefined,
        page,
        limit: 20,
      })
      setProducts(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [q, categoryFilter, activeFilter, page])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  async function handleCreateCategory(e) {
    e.preventDefault()
    if (!newCatName.trim()) return
    setCatBusy(true)
    try {
      const created = await adminService.createCategory({
        name: newCatName.trim(),
        slug: (newCatSlug.trim() || slugify(newCatName)).toLowerCase(),
      })
      setCategories((prev) => [...prev, created])
      setNewCatName('')
      setNewCatSlug('')
      notify({ title: 'Category created', message: created.name, variant: 'success' })
    } catch (err) {
      notify({ title: 'Could not create category', message: err.message, variant: 'error' })
    } finally {
      setCatBusy(false)
    }
  }

  async function handleToggleCategory(cat) {
    try {
      const updated = await adminService.updateCategory(cat.id, { isActive: !cat.isActive })
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)))
      notify({
        title: updated.isActive ? 'Category activated' : 'Category deactivated',
        message: updated.name,
        variant: 'info',
      })
    } catch (err) {
      notify({ title: 'Update failed', message: err.message, variant: 'error' })
    }
  }

  async function handleSaveCategoryEdit(e) {
    e.preventDefault()
    if (!editingCat || !editCatName.trim() || !editCatSlug.trim()) return
    setCatBusy(true)
    try {
      const updated = await adminService.updateCategory(editingCat.id, {
        name: editCatName.trim(),
        slug: slugify(editCatSlug),
      })
      setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? updated : c)))
      setEditingCat(null)
      notify({ title: 'Category updated', message: updated.name, variant: 'success' })
    } catch (err) {
      notify({ title: 'Category update failed', message: err.message, variant: 'error' })
    } finally {
      setCatBusy(false)
    }
  }

  async function handleToggleProduct(product) {
    try {
      const updated = await adminService.updateProduct(product.id, {
        isActive: !product.isActive,
      })
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...updated } : p)))
      notify({
        title: updated.isActive ? 'Product activated' : 'Product deactivated',
        message: product.name,
        variant: 'info',
      })
    } catch (err) {
      notify({ title: 'Status update failed', message: err.message, variant: 'error' })
    }
  }

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">Products &amp; categories</h1>
          <p className="font-body text-body-sm text-text-secondary">
            Manage catalogue items, pricing, images, and active categories.
          </p>
        </div>
        <Link
          to="/admin/products/new"
          className="h-9 px-md rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-sm inline-flex items-center gap-xs self-start"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New product</span>
        </Link>
      </div>

      {/* Inline Category Management */}
      <section className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md border-b border-border pb-md">
          <div>
            <h2 className="font-headline text-headline-sm text-text-primary">Categories</h2>
            <p className="font-body text-body-sm text-text-muted">
              Create or toggle category visibility without deleting historical product references.
            </p>
          </div>
          <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-sm">
            <input
              type="text"
              required
              placeholder="Category name"
              value={newCatName}
              onChange={(e) => {
                setNewCatName(e.target.value)
                if (!newCatSlug) setNewCatSlug(slugify(e.target.value))
              }}
              aria-label="New category name"
              className="h-8 px-sm rounded-md border border-border bg-surface text-body-sm text-text-primary"
            />
            <input
              type="text"
              required
              placeholder="slug"
              value={newCatSlug}
              onChange={(e) => setNewCatSlug(slugify(e.target.value))}
              aria-label="New category slug"
              className="h-8 px-sm rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary w-36"
            />
            <button
              type="submit"
              disabled={catBusy}
              className="h-8 px-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm disabled:opacity-50"
            >
              {catBusy ? 'Adding...' : 'Add category'}
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-sm">
          {categories.map((cat) =>
            editingCat?.id === cat.id ? (
              <form
                key={cat.id}
                onSubmit={handleSaveCategoryEdit}
                className="inline-flex flex-wrap items-center gap-xs px-sm py-xs rounded-md border border-primary bg-surface"
              >
                <input
                  type="text"
                  required
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  aria-label="Edit category name"
                  className="h-7 px-xs rounded border border-border text-body-sm w-32"
                />
                <input
                  type="text"
                  required
                  value={editCatSlug}
                  onChange={(e) => setEditCatSlug(slugify(e.target.value))}
                  aria-label="Edit category slug"
                  className="h-7 px-xs rounded border border-border font-mono text-mono-sm w-28"
                />
                <button
                  type="submit"
                  disabled={catBusy}
                  className="h-7 px-sm rounded bg-primary text-on-primary font-label text-label-sm"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="h-7 px-xs rounded border border-border font-label text-label-sm text-text-secondary"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div
                key={cat.id}
                className="inline-flex items-center gap-sm px-md py-xs rounded-md border border-border bg-surface-subtle"
              >
                <span className="font-label text-label-sm text-text-primary">{cat.name}</span>
                <span className="font-mono text-mono-sm text-text-muted">{cat.slug}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(cat)
                    setEditCatName(cat.name)
                    setEditCatSlug(cat.slug)
                  }}
                  aria-label={`Edit category ${cat.name}`}
                  className="p-0.5 text-text-muted hover:text-text-primary"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleCategory(cat)}
                  className={`px-xs py-0.5 rounded font-label text-label-sm border ${
                    cat.isActive
                      ? 'bg-success-bg text-on-success-bg border-border'
                      : 'bg-surface text-text-muted border-border'
                  }`}
                >
                  {cat.isActive ? 'Active' : 'Inactive'}
                </button>
              </div>
            )
          )}
          {categories.length === 0 && (
            <p className="font-body text-body-sm text-text-muted">No categories loaded.</p>
          )}
        </div>
      </section>

      {/* Product Filters & Table */}
      <section className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-text-muted absolute left-sm top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Search name or SKU..."
              aria-label="Search admin products"
              className="w-full h-9 pl-xl pr-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-sm text-text-primary"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by active state"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-sm text-text-primary"
            >
              <option value="">All statuses</option>
              <option value="true">Active only</option>
              <option value="false">Inactive only</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-lg">
            <AlertBanner
              variant="error"
              title="Unable to load products"
              message={error.message}
              actionLabel="Retry"
              onAction={loadProducts}
            />
          </div>
        )}

        {loading ? (
          <div className="p-lg">
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : products.length === 0 ? (
          <p className="p-xl text-center font-body text-body-sm text-text-muted">
            No products found matching your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Product
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    SKU
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Category
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Price
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Status
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-surface-subtle">
                    <td className="px-md py-md">
                      <div className="flex items-center gap-sm">
                        <div className="w-10 h-10 rounded border border-border bg-surface-subtle overflow-hidden shrink-0">
                          <ProductImage src={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-text-primary truncate max-w-[240px]">
                            {product.name}
                          </p>
                          {product.brand && (
                            <p className="font-body text-body-sm text-text-muted">{product.brand}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-md py-md font-mono text-mono-sm text-text-secondary">
                      {product.sku}
                    </td>
                    <td className="px-md py-md font-body text-body-sm text-text-secondary">
                      {product.categoryName || product.categorySlug || '—'}
                    </td>
                    <td className="px-md py-md font-mono text-mono-sm text-text-primary tabular-nums">
                      {formatInrFromPaise(product.pricePaise)}
                    </td>
                    <td className="px-md py-md">
                      <StatusBadge
                        label={product.isActive ? 'Active' : 'Inactive'}
                        tone={product.isActive ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="px-md py-md text-right">
                      <div className="inline-flex items-center gap-sm">
                        <button
                          type="button"
                          onClick={() => handleToggleProduct(product)}
                          className="h-7 px-sm rounded border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-secondary"
                        >
                          {product.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <Link
                          to={`/admin/products/${encodeURIComponent(product.id)}/edit`}
                          state={{ product }}
                          className="h-7 px-sm rounded border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-accent inline-flex items-center gap-xs"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-lg pb-lg">
          <Pagination
            page={meta.page || page}
            limit={meta.limit || 20}
            total={meta.total || products.length}
            onPageChange={setPage}
          />
        </div>
      </section>
    </div>
  )
}
