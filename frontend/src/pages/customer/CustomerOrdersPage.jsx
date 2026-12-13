import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { orderService } from '../../services/orderService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx'
import { TableSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  ORDER_STATUS_META,
  SHIPMENT_STATUS_META,
  formatInrFromPaise,
  formatIstDateTime,
  isPreDispatchOrder,
} from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const ORDER_STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'placed', label: 'Placed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'returned', label: 'Returned' },
]

export function CustomerOrdersPage() {
  useDocumentTitle('My Orders')
  const { notify } = useToast()

  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0 })
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await orderService.getOrders({
        status: statusFilter || undefined,
        page,
        limit: 10,
      })
      setOrders(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  async function handleConfirmCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await orderService.cancelOrder(cancelTarget.id, cancelReason.trim() || 'Cancelled by customer')
      notify({
        title: 'Order cancelled',
        message: `${cancelTarget.orderNumber} has been cancelled.`,
        variant: 'info',
      })
      setCancelTarget(null)
      setCancelReason('')
      await loadOrders()
    } catch (err) {
      notify({ title: 'Could not cancel order', message: err.message, variant: 'error' })
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="flex flex-col gap-lg">
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div>
            <h1 className="font-headline text-headline-md text-text-primary">My orders</h1>
            <p className="font-body text-body-sm text-text-secondary">
              Track shipments, inspect items, or cancel eligible pre-dispatch orders.
            </p>
          </div>
          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-sm text-text-primary focus:border-primary"
          >
            {ORDER_STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="p-lg">
            <AlertBanner
              variant="error"
              title="Unable to load orders"
              message={error.message}
              actionLabel="Retry"
              onAction={loadOrders}
            />
          </div>
        )}

        {loading ? (
          <div className="p-lg">
            <TableSkeleton rows={4} cols={4} />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-xl">
            <EmptyState
              title="No orders found"
              description={
                statusFilter
                  ? 'No orders match the selected status filter.'
                  : 'You have not placed any orders yet.'
              }
              actionLabel={statusFilter ? 'Show all orders' : 'Browse catalogue'}
              onAction={statusFilter ? () => setStatusFilter('') : undefined}
              actionTo={!statusFilter ? '/products' : undefined}
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {orders.map((order) => {
              const sMeta = SHIPMENT_STATUS_META[order.shipmentStatus] ||
                ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' }
              const canCancel = isPreDispatchOrder(order.shipmentStatus, order.status)

              return (
                <div
                  key={order.id}
                  className="p-lg flex flex-col md:flex-row md:items-center justify-between gap-lg hover:bg-surface-subtle transition-colors duration-state-change"
                >
                  <div className="flex flex-col gap-xs">
                    <div className="flex flex-wrap items-center gap-sm">
                      <span className="font-mono text-mono-md text-text-primary tabular-nums">
                        {order.orderNumber}
                      </span>
                      <StatusBadge
                        label={sMeta.label}
                        tone={sMeta.tone}
                        statusKey={order.shipmentStatus || order.status}
                      />
                    </div>
                    <p className="font-body text-body-sm text-text-muted tabular-nums">
                      Ordered {formatIstDateTime(order.createdAt)}
                      {order.trackingId ? (
                        <>
                          {' '}
                          · Tracking: <span className="font-mono text-text-secondary">{order.trackingId}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-sm shrink-0">
                    <span className="font-headline text-headline-sm text-text-primary tabular-nums">
                      {formatInrFromPaise(order.totalPaise)}
                    </span>
                    <div className="flex items-center gap-sm">
                      <Link
                        to={`/account/orders/${encodeURIComponent(order.id)}`}
                        className="h-8 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center"
                      >
                        View details
                      </Link>
                      {order.trackingId && (
                        <Link
                          to={`/track?id=${encodeURIComponent(order.trackingId)}`}
                          className="h-8 px-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm inline-flex items-center"
                        >
                          Track
                        </Link>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(order)
                            setCancelReason('')
                          }}
                          className="h-8 px-md rounded-md border border-border bg-surface hover:bg-error-bg hover:text-error font-label text-label-sm text-text-secondary inline-flex items-center"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="px-lg pb-lg">
          <Pagination
            page={meta.page || page}
            limit={meta.limit || 10}
            total={meta.total || orders.length}
            onPageChange={setPage}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel order ${cancelTarget?.orderNumber || ''}?`}
        description="Pre-dispatch cancellation releases your reserved inventory immediately."
        confirmLabel="Confirm cancellation"
        tone="error"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setCancelTarget(null)}
      >
        <div className="flex flex-col gap-xs">
          <label htmlFor="cancel-reason" className="font-label text-label-sm text-text-primary">
            Cancellation reason
          </label>
          <input
            id="cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Ordered by mistake / changed delivery plan"
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </ConfirmDialog>
    </div>
  )
}
