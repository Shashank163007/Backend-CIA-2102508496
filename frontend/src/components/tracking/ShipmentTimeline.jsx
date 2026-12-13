import { Check, Truck, AlertTriangle, XCircle, RotateCcw } from 'lucide-react'
import {
  SHIPMENT_STAGES,
  SHIPMENT_STATUS_META,
  formatIstDateTime,
  getShipmentStageIndex,
} from '../../utils/formatters.js'

const EXCEPTION_STATUSES = ['delayed', 'failed_attempt', 'returned_to_sender', 'cancelled']

export function ShipmentTimeline({ currentStatus, events = [], estimatedDelivery }) {
  const isException = EXCEPTION_STATUSES.includes(currentStatus)
  const stageIdx = getShipmentStageIndex(currentStatus)

  // Map latest event per stage status for timestamps & messages (backend orders ascending)
  const stageEventMap = new Map()
  for (const evt of events) {
    stageEventMap.set(evt.status, evt)
  }

  // If currently in an exception state (delayed / failed_attempt / returned_to_sender / cancelled),
  // infer highest reached standard stage from events so completed milestones stay accurate.
  let highestReachedIdx = stageIdx
  if (highestReachedIdx === -1 && events.length > 0) {
    for (const evt of events) {
      const idx = getShipmentStageIndex(evt.status)
      if (idx > highestReachedIdx) highestReachedIdx = idx
    }
  }

  const currentMeta = SHIPMENT_STATUS_META[currentStatus] || { label: currentStatus, tone: 'neutral' }
  const latestExceptionEvent = isException
    ? [...events].reverse().find((e) => e.status === currentStatus) || events.at(-1)
    : null

  return (
    <div className="flex flex-col gap-lg">
      {isException && (
        <div
          role="status"
          className={`rounded-md border p-md flex items-start gap-sm ${
            currentStatus === 'delayed'
              ? 'bg-warning-bg border-border text-on-warning-bg'
              : 'bg-error-bg border-border text-on-error-bg'
          }`}
        >
          {currentStatus === 'delayed' ? (
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : currentStatus === 'returned_to_sender' ? (
            <RotateCcw className="w-5 h-5 mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <XCircle className="w-5 h-5 mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center gap-sm">
              <span className="font-label text-label-md">
                Exception status: {currentMeta.label}
              </span>
              {latestExceptionEvent?.eventTime && (
                <span className="font-mono text-mono-sm tabular-nums">
                  {formatIstDateTime(latestExceptionEvent.eventTime)}
                </span>
              )}
            </div>
            {latestExceptionEvent?.publicMessage && (
              <p className="font-body text-body-sm">{latestExceptionEvent.publicMessage}</p>
            )}
            {latestExceptionEvent?.location && (
              <p className="font-body text-body-sm opacity-90">
                Location: {latestExceptionEvent.location}
              </p>
            )}
          </div>
        </div>
      )}

      <ol className="relative flex flex-col" aria-label="Shipment lifecycle stages">
        {SHIPMENT_STAGES.map((stage, index) => {
          const isLast = index === SHIPMENT_STAGES.length - 1
          const event = stageEventMap.get(stage.key)
          const isCompleted =
            stageIdx !== -1
              ? index < stageIdx || (stageIdx === SHIPMENT_STAGES.length - 1 && index === stageIdx)
              : index <= highestReachedIdx
          const isCurrent = !isException && stageIdx === index && currentStatus !== 'delivered'

          return (
            <li
              key={stage.key}
              className="flex gap-md"
              aria-current={isCurrent ? 'step' : undefined}
            >
              <div className="flex flex-col items-center">
                {isCurrent ? (
                  <div className="w-7 h-7 rounded-full bg-accent text-on-accent flex items-center justify-center shrink-0 ring-4 ring-accent-light">
                    <Truck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                ) : isCompleted ? (
                  <div className="w-7 h-7 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-surface-subtle border border-border-strong text-text-secondary flex items-center justify-center shrink-0">
                    <span className="font-mono text-mono-sm tabular-nums">{index + 1}</span>
                  </div>
                )}

                {!isLast && (
                  <div
                    className={`w-px flex-1 min-h-[24px] my-xs ${
                      isCompleted && index < (stageIdx !== -1 ? stageIdx : highestReachedIdx)
                        ? 'bg-success'
                        : 'bg-border'
                    }`}
                  />
                )}
              </div>

              <div
                className={`flex-1 pb-lg ${
                  isCurrent ? 'bg-accent-light border border-border rounded-md p-md mb-md' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <p
                    className={`font-headline text-headline-sm ${
                      isCurrent || isCompleted ? 'text-text-primary' : 'text-text-secondary'
                    }`}
                  >
                    {stage.label}
                    {isCurrent && (
                      <span className="font-label text-label-sm text-on-accent-light ml-sm">
                        · Current stage
                      </span>
                    )}
                  </p>
                  {event?.eventTime && (
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isCurrent ? 'text-on-accent-light' : 'text-text-muted'
                      }`}
                    >
                      {formatIstDateTime(event.eventTime)}
                    </span>
                  )}
                </div>

                <p
                  className={`font-body text-body-sm mt-xs ${
                    isCurrent
                      ? 'text-text-primary'
                      : isCompleted
                        ? 'text-text-secondary'
                        : 'text-text-muted'
                  }`}
                >
                  {event?.publicMessage ||
                    (stage.key === 'delivered' && estimatedDelivery && !isCompleted
                      ? `Estimated delivery: ${estimatedDelivery}`
                      : stage.description)}
                </p>

                {event?.location && (
                  <p className="font-mono text-mono-sm text-text-muted mt-xs">
                    {event.location}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
