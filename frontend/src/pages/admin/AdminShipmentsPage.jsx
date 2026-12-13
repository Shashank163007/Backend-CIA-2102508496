import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { Pagination } from '../../components/common/Pagination.jsx'
import { TableSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  SHIPMENT_STATUS_META,
  formatIstDate,
  formatIstDateTime,
} from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminShipmentsPage() {
  useDocumentTitle('Admin — Shipments')

  const [shipments, setShipments] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0 })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadShipments = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminService.getShipments({
        q: q.trim() || undefined,
        status: status || undefined,
        page,
        limit: 20,
      })
      setShipments(res.items)
      setMeta(res.meta)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [q, status, page])

  useEffect(() => {
    loadShipments()
  }, [loadShipments])

  return (
    <div className="flex flex-col gap-xl">
      <div>
        <h1 className="font-headline text-headline-lg text-text-primary">Courier shipments</h1>
        <p className="font-body text-body-sm text-text-secondary">
          Advance shipment lifecycle stages, record scan locations, and settle Cash on Delivery.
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
              placeholder="Search tracking ID or order number..."
              aria-label="Search shipments"
              className="w-full h-9 pl-xl pr-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary"
            />
          </div>

          <select
            aria-label="Filter shipments by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="h-9 rounded-md border border-border bg-surface px-md font-label text-label-sm text-text-primary"
          >
            <option value="">All shipment statuses</option>
            {Object.entries(SHIPMENT_STATUS_META).map(([key, metaItem]) => (
              <option key={key} value={key}>
                {metaItem.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="p-lg">
            <AlertBanner
              variant="error"
              title="Unable to load shipments"
              message={error.message}
              actionLabel="Retry"
              onAction={loadShipments}
            />
          </div>
        )}

        {loading ? (
          <div className="p-lg">
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : shipments.length === 0 ? (
          <p className="p-xl text-center font-body text-body-sm text-text-muted">
            No shipments found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Tracking ID
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Order ID
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Status
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Current location
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Est. delivery
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary">
                    Updated
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shipments.map((s) => {
                  const metaItem = SHIPMENT_STATUS_META[s.currentStatus] || {
                    label: s.currentStatus,
                    tone: 'neutral',
                  }
                  return (
                    <tr key={s.id} className="hover:bg-surface-subtle">
                      <td className="px-md py-md font-mono text-mono-sm text-text-primary tabular-nums">
                        {s.trackingId}
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-secondary tabular-nums">
                        {s.orderNumber || '—'}
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge
                          label={metaItem.label}
                          tone={metaItem.tone}
                          statusKey={s.currentStatus}
                        />
                      </td>
                      <td className="px-md py-md font-body text-body-sm text-text-secondary">
                        {s.currentLocation || '—'}
                      </td>
                      <td className="px-md py-md font-body text-body-sm text-text-secondary">
                        {formatIstDate(s.estimatedDelivery)}
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-muted tabular-nums">
                        {formatIstDateTime(s.updatedAt)}
                      </td>
                      <td className="px-md py-md text-right">
                        <Link
                          to={`/admin/shipments/${encodeURIComponent(s.id)}`}
                          className="font-label text-label-sm text-accent hover:underline"
                        >
                          Update status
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
            total={meta.total || shipments.length}
            onPageChange={setPage}
          />
        </div>
      </section>
    </div>
  )
}
