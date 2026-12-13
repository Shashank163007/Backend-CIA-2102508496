import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { RefreshCw } from 'lucide-react'
import { adminService } from '../../services/adminService.js'
import { StatusBadge } from '../../components/common/StatusBadge.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import {
  SHIPMENT_STATUS_META,
  ORDER_STATUS_META,
  formatInrFromPaise,
  formatIstDateTime,
} from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function AdminOverviewPage() {
  useDocumentTitle('Admin Operations Overview')
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await adminService.getOverview()
      setOverview(data)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  if (loading) return <PageSkeleton />

  if (error || !overview) {
    return (
      <AlertBanner
        variant="error"
        title="Unable to load operations overview"
        message={error?.message || 'Overview metrics unavailable.'}
        actionLabel="Retry"
        onAction={loadOverview}
      />
    )
  }

  const rawBreakdown = overview.shipmentBreakdown || {}
  const breakdownEntries = Array.isArray(rawBreakdown)
    ? rawBreakdown.map((row) => ({
        status: row.status || row.currentStatus,
        count: Number(row.count || 0),
      }))
    : Object.entries(rawBreakdown).map(([status, count]) => ({
        status,
        count: Number(count || 0),
      }))

  const chartData = breakdownEntries.map((entry) => ({
    name: SHIPMENT_STATUS_META[entry.status]?.label || entry.status,
    count: entry.count,
  }))
  const totalShipments = breakdownEntries.reduce((sum, item) => sum + item.count, 0)
  const recentOrders = Array.isArray(overview.recentOrders) ? overview.recentOrders : []

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">Operations overview</h1>
          <p className="font-body text-body-sm text-text-secondary">
            Live order counts, paid COD revenue, low-stock alerts, and shipment status breakdown.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary inline-flex items-center gap-xs self-start"
        >
          <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Refresh metrics</span>
        </button>
      </div>

      {/* Real Operational Metrics Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-sm text-text-muted">Total orders</span>
          <span className="font-headline text-headline-lg text-text-primary tabular-nums">
            {Number(overview.orderCount || 0).toLocaleString('en-IN')}
          </span>
          <span className="font-body text-body-sm text-text-secondary">Recorded in database</span>
        </article>

        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-sm text-text-muted">Paid COD revenue</span>
          <span className="font-headline text-headline-lg text-text-primary tabular-nums">
            {formatInrFromPaise(overview.paidRevenuePaise || 0)}
          </span>
          <span className="font-body text-body-sm text-success">Confirmed cash collected</span>
        </article>

        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-sm text-text-muted">Tracked shipments</span>
          <span className="font-headline text-headline-lg text-text-primary tabular-nums">
            {totalShipments.toLocaleString('en-IN')}
          </span>
          <span className="font-body text-body-sm text-info">Across lifecycle stages</span>
        </article>

        <article className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-xs">
          <span className="font-label text-label-sm text-text-muted">Low-stock SKUs</span>
          <span
            className={`font-headline text-headline-lg tabular-nums ${
              Number(overview.lowStockCount || 0) > 0 ? 'text-warning' : 'text-text-primary'
            }`}
          >
            {Number(overview.lowStockCount || 0)}
          </span>
          <Link to="/admin/inventory?lowStock=true" className="font-label text-label-sm text-accent hover:underline">
            Review inventory
          </Link>
        </article>
      </section>

      {/* Recharts Shipment Breakdown + Status Bars */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        <div className="lg:col-span-7 bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
          <div className="border-b border-border pb-md">
            <h2 className="font-headline text-headline-sm text-text-primary">
              Shipment volume by status
            </h2>
            <p className="font-body text-body-sm text-text-muted">
              Current distribution across Shopsted fulfilment stages
            </p>
          </div>
          {chartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#52525B' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#52525B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E4E4E7',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Shipments" fill="#18181B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="font-body text-body-sm text-text-muted py-xl text-center">
              No shipment telemetry recorded yet.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
          <div className="border-b border-border pb-md flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-sm text-text-primary">
                Status breakdown
              </h2>
              <p className="font-body text-body-sm text-text-muted tabular-nums">
                {totalShipments} total shipments
              </p>
            </div>
            <Link to="/admin/shipments" className="font-label text-label-sm text-accent hover:underline">
              Manage all
            </Link>
          </div>

          {breakdownEntries.length > 0 ? (
            <div className="flex flex-col gap-md">
              {breakdownEntries.map((item) => {
                const pct = totalShipments > 0 ? Math.round((item.count / totalShipments) * 100) : 0
                const meta = SHIPMENT_STATUS_META[item.status] || { label: item.status, tone: 'neutral' }
                const barColor =
                  meta.tone === 'error'
                    ? 'bg-error'
                    : meta.tone === 'warning'
                      ? 'bg-warning'
                      : meta.tone === 'success'
                        ? 'bg-success'
                        : meta.tone === 'accent'
                          ? 'bg-accent'
                          : 'bg-primary'
                return (
                  <div key={item.status} className="flex flex-col gap-xs">
                    <div className="flex justify-between font-label text-label-sm">
                      <span className="text-text-primary">{meta.label}</span>
                      <span className="font-mono text-text-secondary tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden">
                      <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="font-body text-body-sm text-text-muted py-lg text-center">
              No shipments recorded yet.
            </p>
          )}
        </div>
      </section>

      {/* Recent Orders Table */}
      <section className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="p-lg border-b border-border flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-text-primary">Recent orders</h2>
          <Link to="/admin/orders" className="font-label text-label-sm text-accent hover:underline">
            Manage all orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="p-xl text-center font-body text-body-sm text-text-muted">
            No orders placed yet.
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
                    Order status
                  </th>
                  <th scope="col" className="px-md py-sm font-label text-label-sm text-text-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.map((order) => {
                  const oMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' }
                  return (
                    <tr key={order.id} className="hover:bg-surface-subtle">
                      <td className="px-md py-md font-mono text-mono-sm text-text-primary tabular-nums">
                        {order.orderNumber}
                      </td>
                      <td className="px-md py-md font-mono text-mono-sm text-text-secondary tabular-nums">
                        {formatIstDateTime(order.createdAt)}
                      </td>
                      <td className="px-md py-md font-body text-body-sm text-text-primary tabular-nums">
                        {formatInrFromPaise(order.totalPaise)}
                      </td>
                      <td className="px-md py-md">
                        <StatusBadge label={oMeta.label} tone={oMeta.tone} statusKey={order.status} />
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
      </section>
    </div>
  )
}
