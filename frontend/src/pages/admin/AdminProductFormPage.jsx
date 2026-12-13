import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Upload, Trash2, Plus, ArrowLeft } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { productService } from '../../services/productService.js'
import { ProductImage } from '../../components/common/ProductImage.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { slugify } from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']

export function AdminProductFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { notify } = useToast()

  useDocumentTitle(isEdit ? 'Admin — Edit Product' : 'Admin — New Product')

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const [categoryId, setCategoryId] = useState('')
  const [sku, setSku] = useState('')
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [description, setDescription] = useState('')
  const [priceRupees, setPriceRupees] = useState('')
  const [originalPriceRupees, setOriginalPriceRupees] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [specRows, setSpecRows] = useState([{ key: '', value: '' }])
  const [images, setImages] = useState([])

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const [imageFile, setImageFile] = useState(null)
  const [imageAlt, setImageAlt] = useState('')
  const [uploading, setUploading] = useState(false)

  const hydrateFromProduct = useCallback((prod) => {
    setCategoryId(prod.categoryId || '')
    setSku(prod.sku || '')
    setSlug(prod.slug || '')
    setName(prod.name || '')
    setBrand(prod.brand || '')
    setDescription(prod.description || '')
    setPriceRupees(
      prod.pricePaise !== undefined && prod.pricePaise !== null
        ? String(Number(prod.pricePaise) / 100)
        : ''
    )
    setOriginalPriceRupees(
      prod.originalPricePaise !== undefined && prod.originalPricePaise !== null
        ? String(Number(prod.originalPricePaise) / 100)
        : ''
    )
    setIsActive(Boolean(prod.isActive ?? true))
    const specsObj = prod.specifications && typeof prod.specifications === 'object' ? prod.specifications : {}
    const entries = Object.entries(specsObj).map(([k, v]) => ({ key: k, value: String(v) }))
    setSpecRows(entries.length > 0 ? entries : [{ key: '', value: '' }])
    setImages(Array.isArray(prod.images) ? prod.images : [])
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const cats = await adminService.getCategories()
      setCategories(cats)

      if (isEdit) {
        let target = location.state?.product || null
        if (!target) {
          const listRes = await adminService.getProducts({ limit: 100, page: 1 })
          target = listRes.items.find((p) => p.id === id) || null
        }
        if (target?.slug) {
          try {
            const detail = await productService.getProductBySlug(target.slug)
            target = { ...target, ...detail }
          } catch {
            // inactive product may not appear on public slug endpoint; fallback to admin row
          }
        }
        if (!target) {
          throw new Error('Product record not found.')
        }
        hydrateFromProduct(target)
      } else if (cats[0]?.id) {
        setCategoryId(cats[0].id)
      }
    } catch (err) {
      setLoadError(err)
    } finally {
      setLoading(false)
    }
  }, [id, isEdit, location.state, hydrateFromProduct])

  useEffect(() => {
    loadData()
  }, [loadData])

  function addSpecRow() {
    setSpecRows((prev) => [...prev, { key: '', value: '' }])
  }

  function updateSpecRow(idx, field, val) {
    setSpecRows((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)))
  }

  function removeSpecRow(idx) {
    setSpecRows((prev) => (prev.length === 1 ? [{ key: '', value: '' }] : prev.filter((_, i) => i !== idx)))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaveError('')

    const pricePaise = Math.round(Number(priceRupees) * 100)
    if (!Number.isFinite(pricePaise) || pricePaise < 0) {
      setSaveError('Please enter a valid non-negative price in INR.')
      return
    }
    const originalPricePaise = originalPriceRupees.trim()
      ? Math.round(Number(originalPriceRupees) * 100)
      : null
    if (originalPricePaise !== null && originalPricePaise < pricePaise) {
      setSaveError('Original price must be greater than or equal to current selling price.')
      return
    }

    const specifications = {}
    specRows.forEach(({ key, value }) => {
      if (key.trim() && value.trim()) {
        specifications[key.trim()] = value.trim()
      }
    })

    const payload = {
      categoryId,
      sku: sku.trim(),
      slug: (slug.trim() || slugify(name)).toLowerCase(),
      name: name.trim(),
      brand: brand.trim() || null,
      description: description.trim(),
      specifications,
      pricePaise,
      originalPricePaise,
      isActive,
    }

    setSaving(true)
    try {
      if (isEdit) {
        await adminService.updateProduct(id, payload)
        notify({ title: 'Product updated', message: payload.name, variant: 'success' })
        navigate('/admin/products')
      } else {
        const created = await adminService.createProduct(payload)
        notify({
          title: 'Product created',
          message: 'You can now upload product images below.',
          variant: 'success',
        })
        navigate(`/admin/products/${encodeURIComponent(created.id)}/edit`, {
          replace: true,
          state: { product: created },
        })
      }
    } catch (err) {
      setSaveError(err.message || 'Could not save product.')
    } finally {
      setSaving(false)
    }
  }

  async function handleUploadImage(e) {
    e.preventDefault()
    if (!id || !imageFile) return
    if (!ALLOWED_MIME.includes(imageFile.type)) {
      notify({
        title: 'Unsupported image type',
        message: 'Only JPEG, PNG, or WebP images are permitted.',
        variant: 'error',
      })
      return
    }
    if (imageFile.size > MAX_IMAGE_BYTES) {
      notify({
        title: 'File too large',
        message: 'Maximum product image size is 5 MiB.',
        variant: 'error',
      })
      return
    }

    setUploading(true)
    try {
      const uploaded = await adminService.uploadProductImage(id, imageFile, imageAlt.trim() || name)
      setImages((prev) => [...prev, uploaded])
      setImageFile(null)
      setImageAlt('')
      notify({ title: 'Image uploaded', variant: 'success' })
    } catch (err) {
      notify({ title: 'Upload failed', message: err.message, variant: 'error' })
    } finally {
      setUploading(false)
    }
  }

  async function handleDeleteImage(imageId) {
    try {
      await adminService.deleteProductImage(id, imageId)
      setImages((prev) => prev.filter((img) => img.id !== imageId))
      notify({ title: 'Image removed', variant: 'info' })
    } catch (err) {
      notify({ title: 'Remove failed', message: err.message, variant: 'error' })
    }
  }

  if (loading) return <PageSkeleton />

  if (loadError) {
    return (
      <AlertBanner
        variant="error"
        title="Unable to load product form"
        message={loadError.message}
        actionLabel="Retry"
        onAction={loadData}
      />
    )
  }

  return (
    <div className="flex flex-col gap-xl max-w-4xl">
      <div className="flex items-center justify-between gap-md">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-xs font-label text-label-sm text-text-secondary hover:text-text-primary mb-xs"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            <span>Back to products</span>
          </Link>
          <h1 className="font-headline text-headline-lg text-text-primary">
            {isEdit ? 'Edit product' : 'Create new product'}
          </h1>
        </div>
      </div>

      {saveError && <AlertBanner variant="error" title="Validation error" message={saveError} />}

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="prod-name" className="font-label text-label-sm text-text-primary">
              Product name
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!isEdit && !slug) {
                  setSlug(slugify(e.target.value))
                }
              }}
              className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="prod-cat" className="font-label text-label-sm text-text-primary">
              Category
            </label>
            <select
              id="prod-cat"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="prod-sku" className="font-label text-label-sm text-text-primary">
              SKU
            </label>
            <input
              id="prod-sku"
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SHP-ELC-1001"
              className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="prod-slug" className="font-label text-label-sm text-text-primary">
              URL slug
            </label>
            <input
              id="prod-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="prod-brand" className="font-label text-label-sm text-text-primary">
              Brand (optional)
            </label>
            <input
              id="prod-brand"
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-sm">
            <div className="flex flex-col gap-xs">
              <label htmlFor="prod-price" className="font-label text-label-sm text-text-primary">
                Price (INR ₹)
              </label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary tabular-nums focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="prod-orig" className="font-label text-label-sm text-text-primary">
                MRP (optional ₹)
              </label>
              <input
                id="prod-orig"
                type="number"
                step="0.01"
                min="0"
                value={originalPriceRupees}
                onChange={(e) => setOriginalPriceRupees(e.target.value)}
                className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary tabular-nums focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="prod-desc" className="font-label text-label-sm text-text-primary">
            Description
          </label>
          <textarea
            id="prod-desc"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="p-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
          />
        </div>

        {/* Specifications Builder */}
        <div className="flex flex-col gap-sm border-t border-border pt-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-text-primary">Specifications</span>
            <button
              type="button"
              onClick={addSpecRow}
              className="inline-flex items-center gap-xs font-label text-label-sm text-accent hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add row</span>
            </button>
          </div>
          {specRows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-sm items-center">
              <input
                type="text"
                placeholder="Attribute (e.g. Weight)"
                value={row.key}
                onChange={(e) => updateSpecRow(idx, 'key', e.target.value)}
                className="sm:col-span-5 h-9 px-sm rounded-md border border-border bg-surface text-body-sm"
              />
              <input
                type="text"
                placeholder="Value (e.g. 250 g)"
                value={row.value}
                onChange={(e) => updateSpecRow(idx, 'value', e.target.value)}
                className="sm:col-span-6 h-9 px-sm rounded-md border border-border bg-surface text-body-sm"
              />
              <button
                type="button"
                onClick={() => removeSpecRow(idx)}
                aria-label="Remove specification row"
                className="sm:col-span-1 h-9 flex items-center justify-center rounded-md text-text-muted hover:text-error hover:bg-error-bg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <label className="flex items-center gap-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-border-strong text-accent focus:ring-accent"
          />
          <span className="font-label text-label-md text-text-primary">
            Active on storefront catalogue
          </span>
        </label>

        <div className="flex items-center justify-end gap-sm border-t border-border pt-md">
          <Link
            to="/admin/products"
            className="h-9 px-lg rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-sm disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>

      {/* Product Image Management (available on edit) */}
      {isEdit && (
        <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
          <div>
            <h2 className="font-headline text-headline-md text-text-primary">Product images</h2>
            <p className="font-body text-body-sm text-text-muted">
              JPEG, PNG, or WebP up to 5 MiB. Uploaded securely through Express to Supabase Storage.
            </p>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="border border-border rounded-md overflow-hidden bg-surface-subtle flex flex-col"
                >
                  <div className="aspect-square">
                    <ProductImage src={img.url} alt={img.altText || name} />
                  </div>
                  <div className="p-xs bg-surface border-t border-border flex items-center justify-between gap-xs">
                    <span className="font-body text-body-sm text-text-muted truncate">
                      {img.altText || 'Image'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(img.id)}
                      aria-label="Delete image"
                      className="p-xs text-text-muted hover:text-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleUploadImage}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-md border-t border-border pt-md"
          >
            <div className="flex-1 flex flex-col gap-xs">
              <label htmlFor="img-file" className="font-label text-label-sm text-text-primary">
                Image file
              </label>
              <input
                id="img-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="text-body-sm text-text-secondary"
              />
            </div>
            <div className="flex-1 flex flex-col gap-xs">
              <label htmlFor="img-alt" className="font-label text-label-sm text-text-primary">
                Alt text
              </label>
              <input
                id="img-alt"
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Front view of product"
                className="h-9 px-md rounded-md border border-border bg-surface text-body-sm"
              />
            </div>
            <button
              type="submit"
              disabled={!imageFile || uploading}
              className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm inline-flex items-center justify-center gap-xs disabled:opacity-50"
            >
              <Upload className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
            </button>
          </form>
        </section>
      )}
    </div>
  )
}
