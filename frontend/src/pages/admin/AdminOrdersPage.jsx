import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { TableSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SHIPMENT_STATUS_META,
  formatInrFromPaise,
  formatIstDateTime,
} from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

const ORDER_STATUS_OPTIONS = ['', 'placed', 'confirmed', 'processing', 'fulfilled', 'cancelled', 'returned']

export function AdminOrdersPage() {
  useDocumentTitle('Admin — Orders')

  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0 })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminService.getOrders({
        q: q.trim() || undefined,
        status: status || undefined,
        page,
        limit: 20,
      })
      setOrders(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [q, status, page])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  return (
    <div className="flex flex-col gap-xl">
      <div>
        <h1 className="font-headline text-headline-lg text-text-primary">Orders</h1>
        <p className="font-body text-body-sm text-text-secondary">
          Review customer orders, COD payment state, and linked shipment progress.
        </p>
      </div>

      <section className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-md">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-text-muted absolute left-sm top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Search order number or tracking ID..."
              aria-label="Search orders"
              className="w-full h-9 pl-xl pr-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <select
            aria-label="Filter orders by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-sm text-text-primary"
          >
            <option value="">All order statuses</option>
            {ORDER_STATUS_OPTIONS.filter(Boolean).map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_META[st]?.label || st}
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
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : orders.length === 0 ? (
          <p className="p-xl text-center font-body text-body-sm text-text-muted">
            No orders found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Order ID
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Placed
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Total
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Order
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Payment
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Shipment
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => {
                  const oMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' }
                  const pMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
                    label: order.paymentStatus || 'pending',
                    tone: 'warning',
                  }
                  const sMeta = SHIPMENT_STATUS_META[order.shipmentStatus] || {
                    label: order.shipmentStatus || '—',
                    tone: 'neutral',
                  }
                  return (
                    <tr key={order.id} className="hover:bg-surface-subtle">
                      <td className="px-md py-md">
                        <p className="font-mono text-mono-sm text-text-primary tabular-nums">
                          {order.orderNumber}
                        </p>
                        {order.trackingId && (
                          <p className="font-mono text-mono-sm text-text-muted">{order.trackingId}</p>
                        )}
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-secondary tabular-nums">
                        {formatIstDateTime(order.createdAt)}
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-primary tabular-nums">
                        {formatInrFromPaise(order.totalPaise)}
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge label={oMeta.label} tone={oMeta.tone} statusKey={order.status} />
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge label={pMeta.label} tone={pMeta.tone} statusKey={order.paymentStatus} />
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge
                          label={sMeta.label}
                          tone={sMeta.tone}
                          statusKey={order.shipmentStatus}
                        />
                      </td>
                      <td className="px-md py-md text-right">
                        <Link
                          to={`/admin/orders/${encodeURIComponent(order.id)}`}
                          className="font-label text-label-sm text-accent hover:underline"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-lg pb-lg">
          <Pagination
            page={meta.page || page}
            limit={meta.limit || 20}
            total={meta.total || orders.length}
            onPageChange={setPage}
          />
        </div>
      </section>
    </div>
  )
}
