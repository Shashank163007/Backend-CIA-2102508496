import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, Copy, Check, Truck, Package } from 'lucide-react'
import { orderService } from '../../services/orderService.js'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { formatInrFromPaise, formatIstDate } from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function OrderConfirmationPage() {
  useDocumentTitle('Order Confirmation')
  const { id } = useParams()
  const location = useLocation()
  const { notify } = useToast()

  const stateOrder = location.state?.order || null
  const [order, setOrder] = useState(stateOrder)
  const [loading, setLoading] = useState(!stateOrder)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const loadOrder = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const detail = await orderService.getOrderById(id)
      setOrder({
        id: detail.id,
        orderNumber: detail.orderNumber,
        trackingId: detail.shipment?.trackingId || detail.trackingId,
        orderStatus: detail.status || detail.orderStatus,
        shipmentStatus: detail.shipment?.currentStatus || detail.shipmentStatus,
        paymentStatus: detail.payment?.status || detail.paymentStatus,
        subtotalPaise: detail.subtotalPaise,
        shippingPaise: detail.shippingPaise,
        totalPaise: detail.totalPaise,
        estimatedDelivery: detail.shipment?.estimatedDelivery || detail.estimatedDelivery,
      })
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!stateOrder) {
      loadOrder()
    }
  }, [stateOrder, loadOrder])

  async function handleCopyTracking() {
    if (!order?.trackingId) return
    try {
      await navigator.clipboard.writeText(order.trackingId)
      setCopied(true)
      notify({ title: 'Tracking ID copied', message: order.trackingId, variant: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify({ title: 'Copy failed', message: 'Copy the tracking ID manually.', variant: 'warning' })
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-lg py-xl">
        <PageSkeleton />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-lg py-2xl">
        <AlertBanner
          variant="error"
          title="Could not load order confirmation"
          message={error?.message || 'Order details unavailable.'}
          actionLabel="Retry"
          onAction={loadOrder}
        />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-lg py-2xl">
      <div className="bg-surface border border-border rounded-lg p-xl lg:p-2xl flex flex-col gap-xl">
        <div className="flex items-start gap-md border-b border-border pb-lg">
          <div className="w-11 h-11 rounded-md bg-success-bg border border-border flex items-center justify-center text-success shrink-0">
            <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <span className="font-label text-label-sm text-success uppercase tracking-wider">
              Order confirmed
            </span>
            <h1 className="font-headline text-headline-lg text-text-primary mt-0.5">
              Thank you for your order
            </h1>
            <p className="font-body text-body-sm text-text-secondary mt-xs">
              Inventory has been reserved and a shipment tracking ID has been assigned.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md bg-surface-subtle border border-border rounded-md p-lg">
          <div>
            <span className="font-label text-label-sm text-text-muted">Order number</span>
            <p className="font-mono text-mono-md text-text-primary tabular-nums mt-0.5">
              {order.orderNumber}
            </p>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Tracking ID</span>
            <div className="flex items-center gap-xs mt-0.5">
              <span className="font-mono text-mono-md text-text-primary tabular-nums">
                {order.trackingId}
              </span>
              <button
                type="button"
                onClick={handleCopyTracking}
                aria-label="Copy tracking ID"
                className="inline-flex items-center gap-xs h-7 px-sm rounded border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-secondary"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Estimated delivery</span>
            <p className="font-body text-body-md text-text-primary mt-0.5">
              {formatIstDate(order.estimatedDelivery)}
            </p>
          </div>

          <div>
            <span className="font-label text-label-sm text-text-muted">Cash on Delivery total</span>
            <p className="font-headline text-headline-sm text-text-primary tabular-nums mt-0.5">
              {formatInrFromPaise(order.totalPaise)}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-md">
          {order.trackingId && (
            <Link
              to={`/track?id=${encodeURIComponent(order.trackingId)}`}
              className="flex-1 h-10 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-md inline-flex items-center justify-center gap-xs"
            >
              <Truck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Track shipment</span>
            </Link>
          )}
          <Link
            to={`/account/orders/${encodeURIComponent(order.id)}`}
            className="flex-1 h-10 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center justify-center gap-xs"
          >
            <Package className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>View order details</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
