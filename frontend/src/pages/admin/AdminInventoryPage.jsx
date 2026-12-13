import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx'
import { TableSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminInventoryPage() {
  useDocumentTitle('Admin — Inventory')
  const [searchParams] = useSearchParams()
  const { notify } = useToast()

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0 })
  const [q, setQ] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('lowStock') === 'true')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [adjustTarget, setAdjustTarget] = useState(null)
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('')
  const [adjusting, setAdjusting] = useState(false)
  const [adjustError, setAdjustError] = useState('')

  const loadInventory = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminService.getInventory({
        q: q.trim() || undefined,
        lowStock: lowStockOnly ? 'true' : undefined,
        page,
        limit: 20,
      })
      setRows(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [q, lowStockOnly, page])

  useEffect(() => {
    loadInventory()
  }, [loadInventory])

  async function handleConfirmAdjust() {
    if (!adjustTarget) return
    const parsedDelta = Number(delta)
    if (!Number.isInteger(parsedDelta) || parsedDelta === 0) {
      setAdjustError('Delta must be a non-zero integer (positive to add, negative to deduct).')
      return
    }
    if (!reason.trim()) {
      setAdjustError('Please enter a reason for the stock adjustment.')
      return
    }

    setAdjusting(true)
    setAdjustError('')
    try {
      await adminService.adjustInventory({
        productId: adjustTarget.productId,
        warehouseId: adjustTarget.warehouseId,
        delta: parsedDelta,
        reason: reason.trim(),
      })
      notify({
        title: 'Inventory adjusted',
        message: `${adjustTarget.sku || adjustTarget.name || adjustTarget.productName}: ${parsedDelta > 0 ? `+${parsedDelta}` : parsedDelta}`,
        variant: 'success',
      })
      setAdjustTarget(null)
      setDelta('')
      setReason('')
      await loadInventory()
    } catch (err) {
      setAdjustError(err.message || 'Stock adjustment rejected.')
    } finally {
      setAdjusting(false)
    }
  }

  return (
    <div className="flex flex-col gap-xl">
      <div>
        <h1 className="font-headline text-headline-lg text-text-primary">Warehouse inventory</h1>
        <p className="font-body text-body-sm text-text-secondary">
          Monitor physical, reserved, and available quantities and record audited stock adjustments.
        </p>
      </div>

      <section className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-md">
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
              placeholder="Search SKU or product name..."
              aria-label="Search inventory"
              className="w-full h-9 pl-xl pr-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <label className="flex items-center gap-sm cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked)
                setPage(1)
              }}
              className="rounded border-border-strong text-accent focus:ring-accent"
            />
            <span className="font-label text-label-sm text-text-primary">Low &amp; out-of-stock only</span>
          </label>
        </div>

        {error && (
          <div className="p-lg">
            <AlertBanner
              variant="error"
              title="Unable to load inventory"
              message={error.message}
              actionLabel="Retry"
              onAction={loadInventory}
            />
          </div>
        )}

        {loading ? (
          <div className="p-lg">
            <TableSkeleton rows={5} cols={7} />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-xl text-center font-body text-body-sm text-text-muted">
            No inventory rows matched your filters.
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
                    Warehouse
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Physical
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Reserved
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Available
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Health
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const physical = Number(row.physicalQuantity ?? 0)
                  const reserved = Number(row.reservedQuantity ?? 0)
                  const available = Number(row.availableQuantity ?? physical - reserved)
                  const threshold = Number(row.lowStockThreshold ?? 5)
                  const health =
                    available <= 0
                      ? { label: 'Out of stock', tone: 'error' }
                      : available <= threshold
                        ? { label: 'Low stock', tone: 'warning' }
                        : { label: 'Healthy', tone: 'success' }

                  return (
                    <tr key={row.id || `${row.productId}-${row.warehouseId}`} className="hover:bg-surface-subtle">
                      <td className="px-md py-md">
                        <p className="font-label text-label-md text-text-primary">
                          {row.name || row.productName}
                        </p>
                        <p className="font-mono text-mono-sm text-text-muted">{row.sku}</p>
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-secondary">
                        {row.warehouseName || row.warehouseCode}
                      </td>
                      <td className="px-md py-md font-mono text-mono-md text-text-primary tabular-nums">
                        {physical}
                      </td>
                      <td className="px-md py-md font-mono text-mono-md text-text-secondary tabular-nums">
                        {reserved}
                      </td>
                      <td className="px-md py-md font-mono text-mono-md text-text-primary tabular-nums font-semibold">
                        {available}
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge label={health.label} tone={health.tone} />
                      </td>
                      <td className="px-md py-md text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustTarget(row)
                            setDelta('')
                            setReason('')
                            setAdjustError('')
                          }}
                          className="h-8 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-accent"
                        >
                          Adjust stock
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-lg pb-lg">
          <Pagination
            page={meta.page || page}
            limit={meta.limit || 20}
            total={meta.total || rows.length}
            onPageChange={setPage}
          />
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(adjustTarget)}
        title={`Adjust stock — ${adjustTarget?.sku || ''}`}
        description={
          adjustTarget
            ? `Current physical: ${adjustTarget.physicalQuantity}, reserved: ${adjustTarget.reservedQuantity}. Physical quantity cannot drop below reserved.`
            : ''
        }
        confirmLabel="Apply adjustment"
        tone="accent"
        busy={adjusting}
        onConfirm={handleConfirmAdjust}
        onCancel={() => !adjusting && setAdjustTarget(null)}
      >
        <div className="flex flex-col gap-md">
          {adjustError && <AlertBanner variant="error" title="Adjustment rejected" message={adjustError} />}
          <div className="flex flex-col gap-xs">
            <label htmlFor="inv-delta" className="font-label text-label-sm text-text-primary">
              Quantity delta (e.g. 10 or -3)
            </label>
            <input
              id="inv-delta"
              type="number"
              step="1"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="inv-reason" className="font-label text-label-sm text-text-primary">
              Reason (audit log)
            </label>
            <input
              id="inv-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Restock receipt / cycle count correction"
              className="h-9 px-md rounded-md border border-border bg-surface text-body-sm"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
