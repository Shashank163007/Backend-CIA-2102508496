import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, Check, RefreshCw } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { ShipmentTimeline } from '../../components/tracking/ShipmentTimeline.jsx'
import {
  SHIPMENT_STATUS_META,
  formatIstDate,
  formatIstDateTime,
} from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminShipmentDetailPage() {
  const { id } = useParams()
  const { notify } = useToast()

  const [shipment, setShipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const [nextStatus, setNextStatus] = useState('')
  const [locationInput, setLocationInput] = useState('')
  const [publicMessage, setPublicMessage] = useState('')
  const [internalRemarks, setInternalRemarks] = useState('')
  const [cashReceived, setCashReceived] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState('')

  useDocumentTitle(shipment?.trackingId ? `Shipment ${shipment.trackingId}` : 'Admin — Shipment Detail')

  const loadShipment = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await adminService.getShipmentById(id)
      setShipment(data)
      const allowed = Array.isArray(data.allowedNextStatuses) ? data.allowedNextStatuses : []
      setNextStatus(allowed[0] || '')
      setLocationInput(data.currentLocation || '')
      setPublicMessage('')
      setInternalRemarks('')
      setCashReceived(false)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadShipment()
  }, [loadShipment])

  async function handleCopy() {
    if (!shipment?.trackingId) return
    try {
      await navigator.clipboard.writeText(shipment.trackingId)
      setCopied(true)
      notify({ title: 'Tracking ID copied', message: shipment.trackingId, variant: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify({ title: 'Copy failed', variant: 'warning' })
    }
  }

  async function handleTransition(e) {
    e.preventDefault()
    if (!shipment || !nextStatus) return
    const trimmedLoc = locationInput.trim()
    if (trimmedLoc && !/^[\p{L}\p{M} .'-]+$/u.test(trimmedLoc)) {
      setUpdateError('Location may contain letters, spaces, periods, hyphens, and apostrophes only (no commas or digits).')
      return
    }
    if (nextStatus === 'delivered' && !cashReceived) {
      setUpdateError('Explicit COD cash receipt confirmation is required before marking delivered.')
      return
    }

    setUpdating(true)
    setUpdateError('')
    try {
      const payload = {
        status: nextStatus,
        expectedStatus: shipment.currentStatus,
        location: trimmedLoc || undefined,
        publicMessage: publicMessage.trim() || undefined,
        internalRemarks: internalRemarks.trim() || undefined,
      }
      if (nextStatus === 'delivered') {
        payload.cashReceived = true
      }

      const updated = await adminService.updateShipmentStatus(id, payload)
      setShipment(updated)
      const allowed = Array.isArray(updated.allowedNextStatuses) ? updated.allowedNextStatuses : []
      setNextStatus(allowed[0] || '')
      setPublicMessage('')
      setInternalRemarks('')
      setCashReceived(false)
      notify({
        title: 'Shipment status updated',
        message: `${updated.trackingId} → ${SHIPMENT_STATUS_META[updated.currentStatus]?.label || updated.currentStatus}`,
        variant: 'success',
      })
    } catch (err) {
      setUpdateError(err.message || 'Status update failed.')
      if (err.status === 409) {
        // Refresh stale shipment state automatically
        await loadShipment()
      }
    } finally {
      setUpdating(false)
    }
  }

  if (loading) return <PageSkeleton />

  if (error || !shipment) {
    return (
      <AlertBanner
        variant="error"
        title="Unable to load shipment"
        message={error?.message || 'Shipment not found.'}
        actionLabel="Retry"
        onAction={loadShipment}
      />
    )
  }

  const allowedNext = Array.isArray(shipment.allowedNextStatuses) ? shipment.allowedNextStatuses : []
  const events = Array.isArray(shipment.events)
    ? shipment.events
    : Array.isArray(shipment.history)
      ? shipment.history
      : []
  const currentMeta = SHIPMENT_STATUS_META[shipment.currentStatus] || {
    label: shipment.currentStatus,
    tone: 'neutral',
  }

  return (
    <div className="flex flex-col gap-xl">
      <div>
        <Link
          to="/admin/shipments"
          className="inline-flex items-center gap-xs font-label text-label-sm text-text-secondary hover:text-text-primary mb-xs"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Back to shipments</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm">
            <h1 className="font-mono text-headline-lg text-text-primary tabular-nums">
              {shipment.trackingId}
            </h1>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy tracking ID"
              className="h-7 px-sm rounded border border-border bg-surface hover:bg-surface-subtle inline-flex items-center gap-xs font-label text-label-sm text-text-secondary"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <StatusBadge
              label={currentMeta.label}
              tone={currentMeta.tone}
              statusKey={shipment.currentStatus}
            />
          </div>

          <button
            type="button"
            onClick={loadShipment}
            className="h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center gap-xs self-start"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.75} />
            <span>Refresh</span>
          </button>
        </div>

        <p className="font-body text-body-sm text-text-secondary mt-xs">
          Estimated delivery: {formatIstDate(shipment.estimatedDelivery)} · Current location:{' '}
          {shipment.currentLocation || '—'} · Last updated: {formatIstDateTime(shipment.updatedAt)}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        {/* Transition Control Form */}
        <section className="xl:col-span-5 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
          <div className="border-b border-border pb-md">
            <h2 className="font-headline text-headline-md text-text-primary">
              Update shipment status
            </h2>
            <p className="font-body text-body-sm text-text-muted">
              Only server-validated next transitions from{' '}
              <span className="font-mono">{shipment.currentStatus}</span> are permitted.
            </p>
          </div>

          {updateError && (
            <AlertBanner variant="error" title="Transition error" message={updateError} />
          )}

          {allowedNext.length === 0 ? (
            <AlertBanner
              variant="info"
              title="Terminal shipment state"
              message={`Shipments in "${currentMeta.label}" cannot transition further.`}
            />
          ) : (
            <form onSubmit={handleTransition} className="flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label htmlFor="next-status" className="font-label text-label-sm text-text-primary">
                  Next status
                </label>
                <select
                  id="next-status"
                  value={nextStatus}
                  onChange={(e) => {
                    setNextStatus(e.target.value)
                    setCashReceived(false)
                    setUpdateError('')
                  }}
                  className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
                >
                  {allowedNext.map((st) => (
                    <option key={st} value={st}>
                      {SHIPMENT_STATUS_META[st]?.label || st} ({st})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="ship-loc" className="font-label text-label-sm text-text-primary">
                  Coarse city / hub location
                </label>
                <input
                  id="ship-loc"
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="e.g. Pune Sortation Hub"
                  className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
                />
                <span className="font-body text-body-sm text-text-muted">
                  Coarse city or hub name (letters, spaces, periods, hyphens only).
                </span>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="ship-pub" className="font-label text-label-sm text-text-primary">
                  Public tracking message (privacy-safe)
                </label>
                <input
                  id="ship-pub"
                  type="text"
                  value={publicMessage}
                  onChange={(e) => setPublicMessage(e.target.value)}
                  placeholder="Arrived at regional sortation facility."
                  className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="ship-rem" className="font-label text-label-sm text-text-primary">
                  Internal remarks (admin-only, never exposed publicly)
                </label>
                <textarea
                  id="ship-rem"
                  rows={2}
                  value={internalRemarks}
                  onChange={(e) => setInternalRemarks(e.target.value)}
                  placeholder="Operator notes, manifest reference, or exception details"
                  className="p-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
                />
              </div>

              {nextStatus === 'delivered' && (
                <label className="p-md rounded-md bg-warning-bg border border-border flex items-start gap-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cashReceived}
                    onChange={(e) => setCashReceived(e.target.checked)}
                    className="mt-0.5 rounded border-border-strong text-accent focus:ring-accent"
                  />
                  <span className="font-label text-label-sm text-on-warning-bg">
                    Confirm Cash on Delivery (COD) payment has been collected in full. Marking delivered settles payment atomically.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={updating}
                className="h-10 rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-md transition-colors duration-state-change"
              >
                {updating ? 'Updating shipment...' : 'Commit status update'}
              </button>
            </form>
          )}
        </section>

        {/* Timeline & Admin Audit History */}
        <section className="xl:col-span-7 flex flex-col gap-xl">
          <div className="bg-surface border border-border rounded-lg p-xl">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md mb-xl">
              Lifecycle timeline
            </h2>
            <ShipmentTimeline
              currentStatus={shipment.currentStatus}
              events={events}
              estimatedDelivery={formatIstDate(shipment.estimatedDelivery)}
            />
          </div>

          <div className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              Audit event log (with internal remarks)
            </h2>
            {events.length === 0 ? (
              <p className="font-body text-body-sm text-text-muted">No tracking events logged.</p>
            ) : (
              <div className="divide-y divide-border">
                {events.map((evt, index) => (
                  <div key={evt.id || index} className="py-md flex flex-col gap-xs">
                    <div className="flex flex-wrap items-center justify-between gap-sm">
                      <span className="font-label text-label-md text-text-primary">
                        {SHIPMENT_STATUS_META[evt.status]?.label || evt.status}
                      </span>
                      <span className="font-mono text-mono-sm text-text-muted tabular-nums">
                        {formatIstDateTime(evt.eventTime)}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-text-secondary">{evt.publicMessage}</p>
                    {evt.location && (
                      <p className="font-mono text-mono-sm text-text-muted">Location: {evt.location}</p>
                    )}
                    {evt.internalRemarks && (
                      <p className="font-body text-body-sm bg-surface-subtle border border-border rounded px-sm py-xs text-text-primary mt-xs">
                        <span className="font-label text-label-sm">Internal: </span>
                        {evt.internalRemarks}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
