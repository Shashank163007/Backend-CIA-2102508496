import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { orderService } from '../../services/orderService.js'
import { profileService } from '../../services/profileService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  SHIPMENT_STATUS_META,
  formatInrFromPaise,
  formatIstDate,
  formatIstDateTime,
} from '../../utils/formatters.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const TERMINAL_SHIPMENT_STATES = ['delivered', 'cancelled', 'returned_to_sender']

export function AccountOverviewPage() {
  useDocumentTitle('Account Overview')
  const { profile, refreshProfile } = useAuth()
  const { notify } = useToast()

  const [orders, setOrders] = useState([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [fullName, setFullName] = useState(profile?.fullName || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    setFullName(profile?.fullName || '')
    setPhone(profile?.phone || '')
  }, [profile])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await orderService.getOrders({ page: 1, limit: 20 })
      setOrders(res.items)
      setTotalOrders(res.meta?.total ?? res.items.length)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  async function handleProfileSave(e) {
    e.preventDefault()
    const normalizedPhone = phone.replace(/[\s()-]/g, '')
    if (normalizedPhone && !/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {
      notify({
        title: 'Invalid phone format',
        message: 'Use 7 to 15 digits with optional leading + (no spaces).',
        variant: 'error',
      })
      return
    }
    setSavingProfile(true)
    try {
      await profileService.updateMe({
        fullName: fullName.trim(),
        phone: normalizedPhone || null,
      })
      await refreshProfile()
      notify({ title: 'Profile updated', variant: 'success' })
    } catch (err) {
      notify({ title: 'Could not update profile', message: err.message, variant: 'error' })
    } finally {
      setSavingProfile(false)
    }
  }

  if (loading) return <PageSkeleton />

  const activeOrders = orders.filter(
    (o) => !TERMINAL_SHIPMENT_STATES.includes(o.shipmentStatus) && o.status !== 'cancelled' && o.status !== 'fulfilled'
  )
  const deliveredOrders = orders.filter(
    (o) => o.shipmentStatus === 'delivered' || o.status === 'fulfilled'
  )
  const activePreview = activeOrders[0] || null
  const recentOrders = orders.slice(0, 5)

  return (
    <div className="flex flex-col gap-xl">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">
            Welcome back, {profile?.fullName || 'Customer'}
          </h1>
          <p className="font-body text-body-md text-text-secondary">
            Monitor active shipments, review order history, and keep your contact details current.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center justify-center h-10 px-lg rounded-md bg-surface text-text-primary border border-border hover:bg-surface-subtle font-label text-label-md shrink-0"
        >
          Continue shopping
        </Link>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          title="Unable to load account summary"
          message={error.message}
          actionLabel="Retry"
          onAction={loadOrders}
        />
      )}

      {/* Real Order Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-lg">
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">Total orders</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-text-primary tabular-nums">
              {totalOrders}
            </span>
            <span className="font-body text-body-sm text-text-muted">All time</span>
          </div>
        </article>

        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">Active orders</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-text-primary tabular-nums">
              {activeOrders.length}
            </span>
            <span className="font-body text-body-sm text-info">In progress</span>
          </div>
        </article>

        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">Delivered orders</span>
          <div className="flex items-baseline justify-between">
            <span className="font-headline text-headline-lg text-text-primary tabular-nums">
              {deliveredOrders.length}
            </span>
            <span className="font-body text-body-sm text-success">Completed</span>
          </div>
        </article>
      </div>

      {/* Active Shipment Tracking Preview */}
      {activePreview && (
        <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md border-b border-border pb-md">
            <div className="flex flex-col gap-xs">
              <div className="flex flex-wrap items-center gap-sm">
                <span className="font-label text-label-sm text-text-muted uppercase tracking-wider">
                  Active shipment
                </span>
                <StatusBadge
                  label={(SHIPMENT_STATUS_META[activePreview.shipmentStatus] || { label: activePreview.shipmentStatus }).label}
                  tone={(SHIPMENT_STATUS_META[activePreview.shipmentStatus] || { tone: 'info' }).tone}
                  statusKey={activePreview.shipmentStatus}
                />
              </div>
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-mono text-mono-md text-text-primary tabular-nums">
                  Tracking: {activePreview.trackingId}
                </span>
                <span className="text-border">|</span>
                <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                  Order: {activePreview.orderNumber}
                </span>
              </div>
            </div>
            <Link
              to={`/account/orders/${encodeURIComponent(activePreview.id)}`}
              className="inline-flex items-center justify-center h-9 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-md shrink-0"
            >
              Track order
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
            <div>
              <span className="font-label text-label-sm text-text-muted">Order total</span>
              <p className="font-headline text-headline-sm text-text-primary mt-xs tabular-nums">
                {formatInrFromPaise(activePreview.totalPaise)}
              </p>
            </div>
            <div>
              <span className="font-label text-label-sm text-text-muted">Estimated delivery</span>
              <p className="font-body text-body-md text-text-primary mt-xs">
                {formatIstDate(activePreview.estimatedDelivery)}
              </p>
            </div>
            <div>
              <span className="font-label text-label-sm text-text-muted">Placed on</span>
              <p className="font-mono text-mono-sm text-text-secondary mt-xs tabular-nums">
                {formatIstDateTime(activePreview.createdAt)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-text-primary">Recent orders</h2>
          <Link to="/account/orders" className="font-label text-label-sm text-accent hover:underline">
            View all orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-xl">
            <EmptyState
              title="No orders yet"
              description="Once you place your first Cash on Delivery order, its status and tracking timeline will appear here."
              actionLabel="Browse catalogue"
              actionTo="/products"
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentOrders.map((order) => {
              const sMeta = SHIPMENT_STATUS_META[order.shipmentStatus] || {
                label: order.shipmentStatus || order.status,
                tone: 'neutral',
              }
              return (
                <div
                  key={order.id}
                  className="p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md hover:bg-surface-subtle transition-colors duration-state-change"
                >
                  <div className="flex flex-col gap-xs">
                    <div className="flex flex-wrap items-center gap-sm">
                      <span className="font-mono text-mono-md text-text-primary tabular-nums">
                        {order.orderNumber}
                      </span>
                      <StatusBadge
                        label={sMeta.label}
                        tone={sMeta.tone}
                        statusKey={order.shipmentStatus}
                      />
                    </div>
                    <p className="font-body text-body-sm text-text-muted tabular-nums">
                      Placed {formatIstDateTime(order.createdAt)}
                      {order.trackingId ? (
                        <>
                          {' '}
                          · Tracking: <span className="font-mono text-text-secondary">{order.trackingId}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-md shrink-0">
                    <span className="font-headline text-headline-sm text-text-primary tabular-nums">
                      {formatInrFromPaise(order.totalPaise)}
                    </span>
                    <Link
                      to={`/account/orders/${encodeURIComponent(order.id)}`}
                      className="h-8 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Contact Profile Update (PATCH /me) */}
      <form
        onSubmit={handleProfileSave}
        className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md"
      >
        <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
          Profile details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="profile-name" className="font-label text-label-sm text-text-primary">
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="profile-phone" className="font-label text-label-sm text-text-primary">
              Phone number
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
