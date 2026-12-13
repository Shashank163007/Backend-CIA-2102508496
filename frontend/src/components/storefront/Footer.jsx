import { Link } from 'react-router-dom'
import { BrandLogo } from '../common/BrandLogo.jsx'
import { useAuth } from '../../hooks/useAuth.js'

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth()

  return (
    <footer className="bg-surface border-t border-border mt-2xl">
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-2xl grid grid-cols-2 md:grid-cols-4 gap-xl">
        <div className="col-span-2 md:col-span-1 flex flex-col gap-sm">
          <BrandLogo to="/" compact />
          <p className="font-body text-body-sm text-text-secondary">
            Discover. Shop. Receive.
          </p>
          <p className="font-body text-body-sm text-text-muted">
            Single-vendor retail storefront with Cash on Delivery and integrated milestone tracking.
          </p>
        </div>

        <div className="flex flex-col gap-xs">
          <h3 className="font-label text-label-md text-text-primary mb-xs">Storefront</h3>
          <Link to="/products" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
            All products
          </Link>
          <Link to="/products?inStock=true" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
            In-stock catalogue
          </Link>
          <Link to="/products?sort=newest" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
            Latest arrivals
          </Link>
        </div>

        <div className="flex flex-col gap-xs">
          <h3 className="font-label text-label-md text-text-primary mb-xs">Orders &amp; Tracking</h3>
          <Link to="/track" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
            Track a shipment
          </Link>
          {!isAdmin && (
            <>
              <Link to={isAuthenticated ? '/account/orders' : '/login'} className="font-body text-body-sm text-text-secondary hover:text-text-primary">
                My orders
              </Link>
              <Link to={isAuthenticated ? '/cart' : '/login'} className="font-body text-body-sm text-text-secondary hover:text-text-primary">
                Shopping cart
              </Link>
            </>
          )}
        </div>

        <div className="flex flex-col gap-xs">
          <h3 className="font-label text-label-md text-text-primary mb-xs">Account</h3>
          {isAuthenticated ? (
            <Link
              to={isAdmin ? '/admin' : '/account'}
              className="font-body text-body-sm text-text-secondary hover:text-text-primary"
            >
              {isAdmin ? 'Admin Operations' : 'Customer Overview'}
            </Link>
          ) : (
            <>
              <Link to="/login" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
                Sign in
              </Link>
              <Link to="/register" className="font-body text-body-sm text-text-secondary hover:text-text-primary">
                Create account
              </Link>
            </>
          )}
          <span className="font-body text-body-sm text-text-muted">Payment: Cash on Delivery (COD)</span>
        </div>
      </div>

      <div className="border-t border-border bg-surface-subtle">
        <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-md flex flex-col sm:flex-row items-center justify-between gap-sm">
          <p className="font-body text-body-sm text-text-secondary">
            © {new Date().getFullYear()} Shopsted. Academic Courier Tracking &amp; Management System.
          </p>
          <p className="font-mono text-mono-sm text-text-secondary">
            Currency: INR (₹) · COD Checkout
          </p>
        </div>
      </div>
    </footer>
  )
}
