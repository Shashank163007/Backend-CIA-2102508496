import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Truck,
  Package,
  RotateCcw,
} from 'lucide-react'

const TONE_CLASSES = {
  success: 'bg-success-bg text-on-success-bg border-border',
  warning: 'bg-warning-bg text-on-warning-bg border-border',
  error: 'bg-error-bg text-on-error-bg border-border',
  info: 'bg-info-bg text-on-info-bg border-border',
  accent: 'bg-accent-light text-on-accent-light border-border',
  neutral: 'bg-surface-subtle text-text-secondary border-border',
}

const STATUS_ICONS = {
  delivered: CheckCircle2,
  fulfilled: CheckCircle2,
  paid: CheckCircle2,
  in_transit: Truck,
  shipped: Truck,
  reached_hub: Truck,
  out_for_delivery: Truck,
  processing: Truck,
  packed: Package,
  confirmed: Package,
  order_placed: Clock,
  placed: Clock,
  pending: Clock,
  delayed: AlertTriangle,
  failed_attempt: AlertTriangle,
  returned_to_sender: RotateCcw,
  returned: RotateCcw,
  cancelled: XCircle,
}

export function StatusBadge({ label, tone = 'neutral', statusKey = null, className = '' }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral
  const Icon = (statusKey && STATUS_ICONS[statusKey]) || null

  return (
    <span
      className={`inline-flex items-center gap-xs px-sm py-0.5 rounded-md border font-label text-label-sm whitespace-nowrap ${toneClass} ${className}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  )
}
