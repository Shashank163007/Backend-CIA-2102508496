import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ReceiptText, Truck, LogOut } from 'lucide-react'
import { Header } from '../components/storefront/Header.jsx'
import { Footer } from '../components/storefront/Footer.jsx'
import { useAuth } from '../hooks/useAuth.js'

const NAV_ITEMS = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'My Orders', icon: ReceiptText, end: false },
  { to: '/track', label: 'Track Shipment', icon: Truck, end: false },
]

export function CustomerLayout() {
  const { profile, user, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      <Header />
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Customer Account Sidebar */}
          <aside className="lg:col-span-3 bg-surface border border-border rounded-lg p-md">
            <div className="px-md py-md border-b border-border mb-sm">
              <p className="font-headline text-headline-sm text-text-primary truncate">
                {profile?.fullName || 'Shopsted Customer'}
              </p>
              <p className="font-body text-body-sm text-text-muted truncate">
                {profile?.email || user?.email}
              </p>
            </div>

            <nav aria-label="Customer account navigation" className="flex flex-row lg:flex-col gap-xs overflow-x-auto">
              {NAV_ITEMS.map((item) => {
                const IconComp = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-md px-md py-sm rounded-md font-label text-label-md whitespace-nowrap transition-colors duration-state-change ${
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
              <div className="hidden lg:block border-t border-border my-xs" />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-md px-md py-sm rounded-md text-error hover:bg-error-bg font-label text-label-md whitespace-nowrap transition-colors duration-state-change"
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </nav>
          </aside>

          {/* Customer Account Content */}
          <section className="lg:col-span-9 min-w-0">
            <Outlet />
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}
