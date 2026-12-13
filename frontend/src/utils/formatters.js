/**
 * Format integer paise into INR with Indian comma grouping (e.g. ₹26,990 or ₹26,990.50).
 */
export function formatInrFromPaise(paise, { showZeroDecimals = false } = {}) {
  const num = Number(paise)
  if (!Number.isFinite(num)) return '₹0'
  const rupees = num / 100
  const hasFraction = num % 100 !== 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction || showZeroDecimals ? 2 : 0,
    maximumFractionDigits: hasFraction || showZeroDecimals ? 2 : 0,
  }).format(rupees)
}

/**
 * Format ISO timestamp or YYYY-MM-DD date string in local IST (Asia/Kolkata).
 */
export function formatIstDate(value) {
  if (!value) return '—'
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00+05:30`)
    : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatIstDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  return `${formatted} IST`
}

export const SHIPMENT_STAGES = [
  {
    key: 'order_placed',
    label: 'Order placed',
    description: 'Order received via Shopsted storefront.',
  },
  {
    key: 'confirmed',
    label: 'Order confirmed',
    description: 'Order verified and warehouse inventory allocated.',
  },
  {
    key: 'packed',
    label: 'Packed',
    description: 'Packed, sealed, and assigned a Shopsted tracking ID.',
  },
  {
    key: 'shipped',
    label: 'Shipped',
    description: 'Dispatched from the Shopsted fulfilment hub.',
  },
  {
    key: 'in_transit',
    label: 'In transit',
    description: 'Moving between regional sortation hubs.',
  },
  {
    key: 'reached_hub',
    label: 'Reached delivery hub',
    description: 'Arrived at the destination city delivery hub.',
  },
  {
    key: 'out_for_delivery',
    label: 'Out for delivery',
    description: 'Assigned to local courier for doorstep delivery.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Delivered to recipient.',
  },
]

export const SHIPMENT_STATUS_META = {
  order_placed: { label: 'Order placed', tone: 'neutral' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  packed: { label: 'Packed', tone: 'warning' },
  shipped: { label: 'Shipped', tone: 'info' },
  in_transit: { label: 'In transit', tone: 'info' },
  reached_hub: { label: 'Reached hub', tone: 'info' },
  out_for_delivery: { label: 'Out for delivery', tone: 'accent' },
  delivered: { label: 'Delivered', tone: 'success' },
  delayed: { label: 'Delayed', tone: 'warning' },
  failed_attempt: { label: 'Failed attempt', tone: 'error' },
  returned_to_sender: { label: 'Returned to sender', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'error' },
}

export const ORDER_STATUS_META = {
  placed: { label: 'Placed', tone: 'neutral' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  processing: { label: 'Processing', tone: 'info' },
  fulfilled: { label: 'Fulfilled', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'error' },
  returned: { label: 'Returned', tone: 'error' },
}

export const PAYMENT_STATUS_META = {
  pending: { label: 'COD pending', tone: 'warning' },
  paid: { label: 'COD paid', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export function getShipmentStageIndex(status) {
  return SHIPMENT_STAGES.findIndex((s) => s.key === status)
}

export function isPreDispatchOrder(shipmentStatus, orderStatus) {
  const preDispatchShipment = ['order_placed', 'confirmed', 'packed'].includes(shipmentStatus)
  const cancellableOrder = !['fulfilled', 'cancelled', 'returned'].includes(orderStatus)
  return preDispatchShipment && cancellableOrder
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function discountPercent(pricePaise, originalPricePaise) {
  if (!originalPricePaise || originalPricePaise <= pricePaise) return 0
  return Math.round(((originalPricePaise - pricePaise) / originalPricePaise) * 100)
}
