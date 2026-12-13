import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Truck, Copy, Check } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SHIPMENT_STATUS_META,
  formatInrFromPaise,
  formatIstDate,
  formatIstDateTime,
  isPreDispatchOrder,
} from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminOrderDetailPage() {
  const { id } = useParams()
  const { notify } = useToast()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [copied, setCopied] = useState(false)

  useDocumentTitle(order?.orderNumber ? `Admin Order ${order.orderNumber}` : 'Admin — Order Detail')

  const loadOrder = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await adminService.getOrderById(id)
      setOrder(data)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  async function handleConfirmCancel() {
    setCancelling(true)
    try {
      await adminService.cancelOrder(id, cancelReason.trim() || 'Cancelled by operations')
      setCancelOpen(false)
      setCancelReason('')
      notify({ title: 'Order cancelled', variant: 'info' })
      await loadOrder()
    } catch (err) {
      notify({ title: 'Cancellation failed', message: err.message, variant: 'error' })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <PageSkeleton />

  if (error || !order) {
    return (
      <AlertBanner
        variant="error"
        title="Unable to load order"
        message={error?.message || 'Order record not found.'}
        actionLabel="Retry"
        onAction={loadOrder}
      />
    )
  }

  const shipment = order.shipment || {}
  const addr = order.shippingAddress || {}
  const oMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' }
  const pMeta = PAYMENT_STATUS_META[order.payment?.status] || {
    label: order.payment?.status || 'pending',
    tone: 'warning',
  }
  const sMeta = SHIPMENT_STATUS_META[shipment.currentStatus] || {
    label: shipment.currentStatus || '—',
    tone: 'neutral',
  }
  const canCancel = isPreDispatchOrder(shipment.currentStatus, order.status)

  return (
    <div className="flex flex-col gap-xl">
      <div>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-xs font-label text-label-sm text-text-secondary hover:text-text-primary mb-xs"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Back to orders</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm">
            <h1 className="font-mono text-headline-lg text-text-primary tabular-nums">
              {order.orderNumber}
            </h1>
            <StatusBadge label={oMeta.label} tone={oMeta.tone} statusKey={order.status} />
            <StatusBadge label={pMeta.label} tone={pMeta.tone} statusKey={order.payment?.status} />
            <StatusBadge
              label={sMeta.label}
              tone={sMeta.tone}
              statusKey={shipment.currentStatus}
            />
          </div>

          <div className="flex items-center gap-sm">
            {shipment.id && (
              <Link
                to={`/admin/shipments/${encodeURIComponent(shipment.id)}`}
                className="h-9 px-md rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-sm inline-flex items-center gap-xs"
              >
                <Truck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Manage shipment</span>
              </Link>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="h-9 px-md rounded-md border border-border bg-surface hover:bg-error-bg text-error font-label text-label-sm"
              >
                Cancel order
              </button>
            )}
          </div>
        </div>
        <p className="font-body text-body-sm text-text-muted mt-xs tabular-nums">
          Placed {formatIstDateTime(order.createdAt)} · Delivery: {order.deliveryType}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        {/* Items */}
        <section className="lg:col-span-7 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
          <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
            Line items
          </h2>
          <div className="divide-y divide-border">
            {(order.items || []).map((item) => (
              <div key={item.id || item.productId} className="py-sm flex justify-between gap-md">
                <div>
                  <p className="font-label text-label-md text-text-primary">{item.productName}</p>
                  <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                    SKU: {item.sku} · Qty: {item.quantity} × {formatInrFromPaise(item.unitPricePaise)}
                  </p>
                </div>
                <span className="font-mono text-mono-md text-text-primary tabular-nums">
                  {formatInrFromPaise(Number(item.unitPricePaise) * Number(item.quantity))}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-border pt-md flex flex-col gap-xs">
            <div className="flex justify-between font-body text-body-sm text-text-secondary">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatInrFromPaise(order.subtotalPaise)}</span>
            </div>
            <div className="flex justify-between font-body text-body-sm text-text-secondary">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">{formatInrFromPaise(order.shippingPaise)}</span>
            </div>
            <div className="flex justify-between font-headline text-headline-sm text-text-primary border-t border-border pt-xs">
              <span>Total (COD)</span>
              <span className="tabular-nums">{formatInrFromPaise(order.totalPaise)}</span>
            </div>
          </div>
        </section>

        {/* Customer Delivery & Shipment */}
        <aside className="lg:col-span-5 flex flex-col gap-lg">
          <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md mb-xs">
              Customer delivery details
            </h2>
            <p className="font-label text-label-md text-text-primary">{addr.recipientName}</p>
            <p className="font-body text-body-sm text-text-secondary">
              {addr.line1}
              {addr.line2 ? `, ${addr.line2}` : ''}
            </p>
            <p className="font-body text-body-sm text-text-secondary">
              {addr.city}, {addr.state}{' '}
              <span className="font-mono text-mono-sm tabular-nums">{addr.postalCode}</span>
            </p>
            {addr.phone && (
              <p className="font-mono text-mono-sm text-text-muted mt-xs tabular-nums">
                Phone: {addr.phone}
              </p>
            )}
          </div>

          <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-sm">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              Shipment summary
            </h2>
            <div className="flex justify-between items-center font-body text-body-sm">
              <span className="text-text-secondary">Tracking ID</span>
              <div className="flex items-center gap-xs">
                <span className="font-mono text-text-primary">{shipment.trackingId || '—'}</span>
                {shipment.trackingId && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shipment.trackingId)
                        setCopied(true)
                        notify({ title: 'Tracking ID copied', message: shipment.trackingId, variant: 'success' })
                        window.setTimeout(() => setCopied(false), 2000)
                      } catch {
                        notify({ title: 'Copy failed', variant: 'warning' })
                      }
                    }}
                    aria-label="Copy tracking ID"
                    className="p-1 rounded border border-border bg-surface-subtle hover:bg-surface text-text-secondary"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
            <div className="flex justify-between font-body text-body-sm">
              <span className="text-text-secondary">Estimated delivery</span>
              <span className="text-text-primary">{formatIstDate(shipment.estimatedDelivery)}</span>
            </div>
            <div className="flex justify-between font-body text-body-sm">
              <span className="text-text-secondary">Current location</span>
              <span className="text-text-primary">{shipment.currentLocation || '—'}</span>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title={`Cancel order ${order.orderNumber}?`}
        description="This releases reserved inventory and cancels the shipment before dispatch."
        confirmLabel="Confirm cancellation"
        tone="error"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setCancelOpen(false)}
      >
        <div className="flex flex-col gap-xs">
          <label htmlFor="admin-cancel-reason" className="font-label text-label-sm text-text-primary">
            Cancellation reason
          </label>
          <input
            id="admin-cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Operational cancellation reason"
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm"
          />
        </div>
      </ConfirmDialog>
    </div>
  )
}
