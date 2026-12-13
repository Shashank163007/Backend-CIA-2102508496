import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, Copy, Check, RefreshCw } from 'lucide-react'
import { orderService } from '../../services/orderService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { ShipmentTimeline } from '../../components/tracking/ShipmentTimeline.jsx'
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

export function CustomerOrderDetailPage() {
  const { id } = useParams()
  const { notify } = useToast()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useDocumentTitle(order?.orderNumber ? `Order ${order.orderNumber}` : 'Order Details')

  const loadOrder = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await orderService.getOrderById(id)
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

  async function handleCopyTracking() {
    const trackingId = order?.shipment?.trackingId
    if (!trackingId) return
    try {
      await navigator.clipboard.writeText(trackingId)
      setCopied(true)
      notify({ title: 'Tracking ID copied', message: trackingId, variant: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify({ title: 'Copy failed', message: 'Copy the tracking ID manually.', variant: 'warning' })
    }
  }

  async function handleConfirmCancel() {
    setCancelling(true)
    try {
      await orderService.cancelOrder(id, cancelReason.trim() || 'Cancelled by customer')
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
      <div className="flex flex-col gap-md">
        <AlertBanner
          variant="error"
          title="Unable to load order details"
          message={error?.message || 'Order not found.'}
          actionLabel="Retry"
          onAction={loadOrder}
        />
        <Link to="/account/orders" className="font-label text-label-md text-accent hover:underline">
          Back to my orders
        </Link>
      </div>
    )
  }

  const shipment = order.shipment || {}
  const events = Array.isArray(shipment.events) ? shipment.events : []
  const orderMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' }
  const shipmentMeta = SHIPMENT_STATUS_META[shipment.currentStatus] || {
    label: shipment.currentStatus || 'Pending',
    tone: 'neutral',
  }
  const paymentMeta = PAYMENT_STATUS_META[order.payment?.status] || {
    label: order.payment?.status || 'COD pending',
    tone: 'warning',
  }
  const canCancel = isPreDispatchOrder(shipment.currentStatus, order.status)
  const addr = order.shippingAddress || {}

  return (
    <div className="flex flex-col gap-xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-xs font-body text-body-sm text-text-muted">
        <Link to="/account" className="hover:text-text-primary">
          Account
        </Link>
        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        <Link to="/account/orders" className="hover:text-text-primary">
          My Orders
        </Link>
        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        <span className="font-mono text-text-primary">{order.orderNumber}</span>
      </nav>

      {/* Summary Header Card */}
      <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md border-b border-border pb-lg">
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center gap-sm">
              <h1 className="font-mono text-headline-md text-text-primary tabular-nums">
                {order.orderNumber}
              </h1>
              <StatusBadge label={orderMeta.label} tone={orderMeta.tone} statusKey={order.status} />
              <StatusBadge
                label={shipmentMeta.label}
                tone={shipmentMeta.tone}
                statusKey={shipment.currentStatus}
              />
              <StatusBadge label={paymentMeta.label} tone={paymentMeta.tone} statusKey={order.payment?.status} />
            </div>
            <p className="font-body text-body-sm text-text-muted tabular-nums">
              Placed on {formatIstDateTime(order.createdAt)} · Delivery: {order.deliveryType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              onClick={loadOrder}
              className="h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center gap-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Refresh</span>
            </button>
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

        {/* Shipment Tracking Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          <div>
            <span className="font-label text-label-sm text-text-muted">Tracking ID</span>
            <div className="flex items-center gap-xs mt-xs">
              <span className="font-mono text-mono-md text-text-primary tabular-nums">
                {shipment.trackingId || '—'}
              </span>
              {shipment.trackingId && (
                <button
                  type="button"
                  onClick={handleCopyTracking}
                  aria-label="Copy tracking ID"
                  className="p-1 rounded border border-border bg-surface-subtle hover:bg-surface text-text-secondary"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Estimated delivery</span>
            <p className="font-headline text-headline-sm text-text-primary mt-xs">
              {formatIstDate(shipment.estimatedDelivery)}
            </p>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Current known location</span>
            <p className="font-headline text-headline-sm text-text-primary mt-xs">
              {shipment.currentLocation || 'Fulfilment hub'}
            </p>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Last update</span>
            <p className="font-mono text-mono-sm text-text-primary mt-xs tabular-nums">
              {formatIstDateTime(shipment.updatedAt || order.updatedAt)}
            </p>
          </div>
        </div>
      </section>

      {/* Timeline + Delivery Details & Items */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        <section className="xl:col-span-7 bg-surface border border-border rounded-lg p-xl">
          <div className="flex items-center justify-between border-b border-border pb-md mb-xl">
            <h2 className="font-headline text-headline-md text-text-primary">Shipment timeline</h2>
            {shipment.trackingId && (
              <Link
                to={`/track?id=${encodeURIComponent(shipment.trackingId)}`}
                className="font-label text-label-sm text-accent hover:underline"
              >
                Public tracking view
              </Link>
            )}
          </div>

          <ShipmentTimeline
            currentStatus={shipment.currentStatus}
            events={events}
            estimatedDelivery={formatIstDate(shipment.estimatedDelivery)}
          />
        </section>

        <aside className="xl:col-span-5 flex flex-col gap-xl">
          {/* Delivery Address */}
          <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              Delivery details
            </h2>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-text-muted">Recipient</span>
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
                <p className="font-mono text-mono-sm text-text-muted tabular-nums mt-xs">
                  Phone: {addr.phone}
                </p>
              )}
            </div>
            <div className="border-t border-border pt-md flex flex-col gap-xs">
              <span className="font-label text-label-sm text-text-muted">Payment</span>
              <p className="font-body text-body-sm text-text-primary">
                Cash on Delivery · {formatInrFromPaise(order.totalPaise)} ({paymentMeta.label})
              </p>
            </div>
          </div>

          {/* Items & Breakdown */}
          <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              Purchased products
            </h2>
            <div className="divide-y divide-border">
              {(order.items || []).map((item) => (
                <div key={item.id || item.productId} className="py-sm flex justify-between gap-md">
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-text-primary">{item.productName}</p>
                    <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                      SKU: {item.sku} · Qty: {item.quantity} × {formatInrFromPaise(item.unitPricePaise)}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-text-primary tabular-nums shrink-0">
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
                <span>Shipping ({order.deliveryType})</span>
                <span className="font-mono tabular-nums">{formatInrFromPaise(order.shippingPaise)}</span>
              </div>
              <div className="flex justify-between font-headline text-headline-sm text-text-primary pt-xs border-t border-border">
                <span>Total</span>
                <span className="tabular-nums">{formatInrFromPaise(order.totalPaise)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title={`Cancel order ${order.orderNumber}?`}
        description="Cancellation is only permitted before dispatch and releases your reserved stock."
        confirmLabel="Confirm cancellation"
        tone="error"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setCancelOpen(false)}
      >
        <div className="flex flex-col gap-xs">
          <label htmlFor="detail-cancel-reason" className="font-label text-label-sm text-text-primary">
            Reason
          </label>
          <input
            id="detail-cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation"
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </ConfirmDialog>
    </div>
  )
}
