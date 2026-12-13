import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Copy, Check, Search } from 'lucide-react'
import { trackingService } from '../../services/trackingService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { ShipmentTimeline } from '../../components/tracking/ShipmentTimeline.jsx'
import {
  SHIPMENT_STAGES,
  SHIPMENT_STATUS_META,
  formatIstDate,
  formatIstDateTime,
  getShipmentStageIndex,
} from '../../utils/formatters.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function TrackPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialId = searchParams.get('id') || ''
  const [inputId, setInputId] = useState(initialId)
  const [shipment, setShipment] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const { notify } = useToast()

  useDocumentTitle(shipment?.trackingId ? `Track ${shipment.trackingId}` : 'Shipment Tracking')

  const lookupTracking = useCallback(async (idToFind) => {
    const cleaned = idToFind.trim()
    if (!cleaned) {
      setShipment(null)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await trackingService.trackById(cleaned)
      setShipment(data)
    } catch (err) {
      setShipment(null)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setInputId(initialId)
    if (initialId) {
      lookupTracking(initialId)
    } else {
      setShipment(null)
      setError(null)
    }
  }, [initialId, lookupTracking])

  function handleSubmit(e) {
    e.preventDefault()
    const cleaned = inputId.trim()
    if (!cleaned) return
    setSearchParams({ id: cleaned })
  }

  async function handleCopy() {
    if (!shipment?.trackingId) return
    try {
      await navigator.clipboard.writeText(shipment.trackingId)
      setCopied(true)
      notify({ title: 'Tracking ID copied', message: shipment.trackingId, variant: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify({ title: 'Copy failed', message: 'Please copy the tracking ID manually.', variant: 'warning' })
    }
  }

  const events = Array.isArray(shipment?.timeline)
    ? shipment.timeline
    : Array.isArray(shipment?.events)
      ? shipment.events
      : []

  const statusMeta = shipment
    ? SHIPMENT_STATUS_META[shipment.currentStatus] || { label: shipment.currentStatus, tone: 'neutral' }
    : null
  const stageIdx = shipment ? getShipmentStageIndex(shipment.currentStatus) : -1
  const currentLocation = shipment?.city || shipment?.currentLocation || 'In fulfilment network'

  return (
    <div className="max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
      {/* Lookup Bar */}
      <section className="bg-surface border border-border rounded-lg p-lg mb-xl flex flex-col md:flex-row md:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">Shipment tracking</h1>
          <p className="font-body text-body-sm text-text-secondary">
            Enter a Shopsted tracking ID to view privacy-safe milestone status and history.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-sm w-full md:w-auto">
          <input
            type="text"
            value={inputId}
            onChange={(e) => setInputId(e.target.value)}
            placeholder="e.g. SHP-TRK-..."
            aria-label="Shipment tracking ID"
            className="h-10 sm:w-72 px-md rounded-md border border-border bg-surface font-mono text-mono-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={loading || !inputId.trim()}
            className="h-10 px-lg rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-md whitespace-nowrap inline-flex items-center justify-center gap-xs transition-colors duration-state-change"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{loading ? 'Looking up...' : 'Track shipment'}</span>
          </button>
        </form>
      </section>

      {error && (
        <AlertBanner
          variant="error"
          title={error.status === 404 ? 'Tracking ID not found' : 'Unable to retrieve tracking details'}
          message={
            error.status === 404
              ? `No shipment matched "${initialId}". Verify the tracking ID and try again.`
              : error.message
          }
          actionLabel="Retry"
          onAction={() => lookupTracking(initialId)}
          className="mb-xl"
        />
      )}

      {!initialId && !loading && !shipment && !error && (
        <EmptyState
          title="Enter a tracking ID above"
          description="Public tracking displays current shipment stage, estimated delivery date, coarse city location, and milestone events without exposing personal details."
        />
      )}

      {loading && (
        <div className="bg-surface border border-border rounded-lg p-xl animate-pulse flex flex-col gap-md">
          <div className="h-6 w-56 bg-surface-subtle rounded" />
          <div className="h-24 w-full bg-surface-subtle rounded" />
          <div className="h-64 w-full bg-surface-subtle rounded" />
        </div>
      )}

      {!loading && shipment && (
        <>
          {/* Privacy-Safe Summary Card */}
          <section className="bg-surface border border-border rounded-lg p-xl mb-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-lg border-b border-border pb-lg mb-lg">
              <div className="flex flex-col gap-xs">
                <div className="flex flex-wrap items-center gap-md">
                  <span className="font-mono text-headline-md text-text-primary tabular-nums">
                    {shipment.trackingId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy tracking ID"
                    className="inline-flex items-center gap-xs h-7 px-sm rounded-md border border-border bg-surface-subtle hover:bg-surface text-text-secondary font-label text-label-sm"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-success" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy ID'}</span>
                  </button>
                  <StatusBadge
                    label={statusMeta.label}
                    tone={statusMeta.tone}
                    statusKey={shipment.currentStatus}
                  />
                </div>
                <p className="font-body text-body-sm text-text-muted">
                  Public tracking projection · Recipient address, identity, and payment details are omitted for privacy.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-lg">
              <div>
                <span className="font-label text-label-sm text-text-muted">Estimated delivery</span>
                <p className="font-headline text-headline-sm text-text-primary mt-xs">
                  {formatIstDate(shipment.estimatedDelivery)}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-text-muted">Current known location</span>
                <p className="font-headline text-headline-sm text-text-primary mt-xs">
                  {currentLocation}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-text-muted">Last updated</span>
                <p className="font-mono text-mono-md text-text-primary mt-xs tabular-nums">
                  {formatIstDateTime(shipment.lastUpdated || shipment.updatedAt)}
                </p>
              </div>
            </div>
          </section>

          {/* 8-Stage Timeline + Scan History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
            <section className="lg:col-span-7 bg-surface border border-border rounded-lg p-xl">
              <div className="flex items-center justify-between border-b border-border pb-md mb-xl">
                <h2 className="font-headline text-headline-md text-text-primary">Shipment progress</h2>
                {stageIdx !== -1 && (
                  <span className="font-label text-label-sm text-text-muted tabular-nums">
                    Stage {stageIdx + 1} of {SHIPMENT_STAGES.length}
                  </span>
                )}
              </div>

              <ShipmentTimeline
                currentStatus={shipment.currentStatus}
                events={events}
                estimatedDelivery={formatIstDate(shipment.estimatedDelivery)}
              />
            </section>

            <aside className="lg:col-span-5 bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
              <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
                Tracking history
              </h2>
              {events.length > 0 ? (
                <div className="divide-y divide-border">
                  {[...events].reverse().map((evt, index) => {
                    const meta = SHIPMENT_STATUS_META[evt.status] || { label: evt.status }
                    return (
                      <div key={evt.id || index} className="py-md flex flex-col gap-xs">
                        <div className="flex flex-wrap items-center justify-between gap-sm">
                          <span className="font-label text-label-md text-text-primary">
                            {meta.label}
                          </span>
                          <span className="font-mono text-mono-sm text-text-muted tabular-nums">
                            {formatIstDateTime(evt.eventTime)}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-text-secondary">
                          {evt.publicMessage}
                        </p>
                        {evt.location && (
                          <span className="font-mono text-mono-sm text-text-muted">
                            {evt.location}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="font-body text-body-sm text-text-muted">
                  No tracking scan events recorded yet.
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
