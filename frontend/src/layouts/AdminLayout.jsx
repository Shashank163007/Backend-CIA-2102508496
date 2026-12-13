import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Package,
  Warehouse,
  ShoppingBag,
  Truck,
  Menu,
  X,
  ChevronRight,
  LogOut,
  ExternalLink,
} from 'lucide-react'
import { BrandLogo } from '../components/common/BrandLogo.jsx'
import { useAuth } from '../hooks/useAuth.js'

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/products', label: 'Products & Categories', icon: Package, end: false },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false },
  { to: '/admin/shipments', label: 'Shipments', icon: Truck, end: false },
]

function getBreadcrumbLabel(pathname) {
  if (pathname === '/admin') return 'Overview'
  if (pathname.startsWith('/admin/products/new')) return 'New Product'
  if (pathname.includes('/edit')) return 'Edit Product'
  if (pathname.startsWith('/admin/products')) return 'Products & Categories'
  if (pathname.startsWith('/admin/inventory')) return 'Inventory'
  if (pathname.startsWith('/admin/orders/')) return 'Order Detail'
  if (pathname.startsWith('/admin/orders')) return 'Orders'
  if (pathname.startsWith('/admin/shipments/')) return 'Shipment Detail'
  if (pathname.startsWith('/admin/shipments')) return 'Shipments'
  return 'Operations'
}

export function AdminLayout() {
  const { profile, user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const initials = (profile?.fullName || 'AD')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className="h-14 px-lg border-b border-border flex items-center justify-between">
          <BrandLogo to="/admin" compact badge="OPS" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin sidebar"
            className="lg:hidden p-xs rounded-md text-text-muted hover:text-text-primary"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav aria-label="Administrator navigation" className="p-sm flex flex-col gap-xs">
          {ADMIN_NAV.map((item) => {
            const IconComp = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-md px-md py-sm rounded-md font-label text-label-md transition-colors duration-state-change ${
                    isActive
                      ? 'bg-accent-light text-on-accent-light'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`
                }
              >
                <IconComp className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="p-md border-t border-border flex flex-col gap-sm">
        <Link
          to="/"
          className="flex items-center justify-between px-sm py-xs rounded-md text-text-secondary hover:bg-surface-subtle hover:text-text-primary font-label text-label-sm"
        >
          <span>View storefront</span>
          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <div className="flex items-center justify-between gap-sm pt-xs border-t border-border">
          <div className="flex items-center gap-sm min-w-0">
            <div className="w-8 h-8 rounded-md bg-primary text-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
              {initials}
            </div>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-label text-label-sm text-text-primary truncate">
                {profile?.fullName || 'Operations Admin'}
              </span>
              <span className="font-body text-body-sm text-text-muted truncate">
                {profile?.email || user?.email}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-xs rounded-md text-text-secondary hover:text-error hover:bg-error-bg shrink-0"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-background text-text-primary">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:block w-60 shrink-0 bg-surface border-r border-border sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-primary/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[85vw] bg-surface border-r border-border h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-surface border-b border-border px-lg lg:px-xl flex items-center justify-between gap-md sticky top-0 z-20">
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-xs rounded-md border border-border bg-surface hover:bg-surface-subtle"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-xs font-label text-label-md text-text-muted">
              <Link to="/admin" className="hover:text-text-primary">
                Operations
              </Link>
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-text-primary">{getBreadcrumbLabel(location.pathname)}</span>
            </nav>
          </div>

          <div className="flex items-center gap-sm">
            <Link
              to="/admin/products/new"
              className="h-8 px-md rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm inline-flex items-center transition-colors duration-state-change"
            >
              + Add product
            </Link>
            <Link
              to="/admin/shipments"
              className="hidden sm:inline-flex h-8 px-md rounded-md bg-accent text-on-accent hover:bg-accent-hover font-label text-label-sm items-center transition-colors duration-state-change"
            >
              Update shipments
            </Link>
          </div>
        </header>

        <main className="flex-1 p-lg lg:p-xl max-w-[1440px] w-full">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
