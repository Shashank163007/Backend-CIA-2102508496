import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  ShoppingCart,
  User,
  Package,
  Truck,
  Menu,
  X,
  ShieldCheck,
  LogIn,
} from 'lucide-react'
import { BrandLogo } from '../common/BrandLogo.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { productService } from '../../services/productService.js'

export function Header() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isAuthenticated, isAdmin, isCustomer, profile } = useAuth()
  const { itemCount } = useCart()

  const [categories, setCategories] = useState([])
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setSelectedCategory(searchParams.get('category') || '')
  }, [searchParams])

  useEffect(() => {
    let active = true
    productService
      .getCategories()
      .then((rows) => {
        if (active) setCategories(rows)
      })
      .catch(() => {
        if (active) setCategories([])
      })
    return () => {
      active = false
    }
  }, [])

  function handleSearchSubmit(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (selectedCategory) params.set('category', selectedCategory)
    const qs = params.toString()
    navigate(qs ? `/products?${qs}` : '/products')
    setMobileMenuOpen(false)
  }

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-30">
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl h-16 flex items-center justify-between gap-md lg:gap-lg">
        {/* Logo + Mobile Menu Toggle */}
        <div className="flex items-center gap-md shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-border bg-surface text-text-primary hover:bg-surface-subtle"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
          <BrandLogo to="/" />
        </div>

        {/* Desktop Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden sm:flex flex-1 max-w-2xl items-center"
          role="search"
        >
          <div className="flex w-full h-10 rounded-md border border-border bg-surface overflow-hidden focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
            <select
              aria-label="Category filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-full bg-surface-subtle border-0 border-r border-border px-md font-label text-label-sm text-text-secondary focus:ring-0 max-w-[160px]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              maxLength={120}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, brands, or SKUs..."
              aria-label="Search products"
              className="flex-1 h-full border-0 px-md text-body-md text-text-primary placeholder:text-text-muted focus:ring-0"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="h-full px-lg bg-primary text-on-primary hover:bg-primary-hover flex items-center justify-center transition-colors duration-state-change"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Utility Actions */}
        <div className="flex items-center gap-sm lg:gap-md shrink-0">
          {isAdmin ? (
            <Link
              to="/admin"
              className="inline-flex items-center gap-xs h-9 px-md rounded-md bg-accent-light text-on-accent-light border border-border hover:border-border-strong font-label text-label-md transition-colors duration-state-change"
            >
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Admin Console</span>
            </Link>
          ) : isAuthenticated ? (
            <>
              <Link
                to="/account"
                className="hidden lg:flex items-center gap-xs px-sm py-xs rounded-md hover:bg-surface-subtle transition-colors duration-state-change"
              >
                <User className="w-5 h-5 text-text-secondary" strokeWidth={1.75} aria-hidden="true" />
                <div className="flex flex-col leading-tight">
                  <span className="font-label text-label-sm text-text-muted">Account</span>
                  <span className="font-label text-label-md text-text-primary max-w-[130px] truncate">
                    {profile?.fullName || 'Customer'}
                  </span>
                </div>
              </Link>
              <Link
                to="/account/orders"
                className="hidden md:flex items-center gap-xs px-sm py-xs rounded-md hover:bg-surface-subtle transition-colors duration-state-change"
              >
                <Package className="w-5 h-5 text-text-secondary" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-label text-label-md text-text-primary">Orders</span>
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-xs h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-md text-text-primary transition-colors duration-state-change"
            >
              <LogIn className="w-4 h-4 text-text-secondary" strokeWidth={1.75} aria-hidden="true" />
              <span>Sign in</span>
            </Link>
          )}

          {!isAdmin && (
            <Link
              to={isCustomer ? '/cart' : '/login'}
              state={!isCustomer ? { from: { pathname: '/cart' } } : undefined}
              aria-label={`Shopping cart (${itemCount} items)`}
              className="relative inline-flex items-center gap-xs h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle transition-colors duration-state-change"
            >
              <ShoppingCart className="w-[18px] h-[18px] text-text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline font-label text-label-md text-text-primary">Cart</span>
              {isCustomer && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-xs rounded-full bg-accent text-on-accent font-label text-label-sm tabular-nums">
                  {itemCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="sm:hidden border-t border-border px-lg py-sm bg-surface">
        <form onSubmit={handleSearchSubmit} className="flex w-full h-9 rounded-md border border-border bg-surface overflow-hidden focus-within:border-primary" role="search">
          <input
            type="search"
            maxLength={120}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or SKUs..."
            aria-label="Search products"
            className="flex-1 h-full border-0 px-md text-body-sm text-text-primary placeholder:text-text-muted focus:ring-0"
          />
          <button
            type="submit"
            aria-label="Search"
            className="h-full px-md bg-primary text-on-primary flex items-center justify-center"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </form>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-border bg-surface px-lg py-md flex flex-col gap-xs">
          <Link
            to="/products"
            onClick={() => setMobileMenuOpen(false)}
            className="py-sm font-label text-label-md text-text-primary border-b border-border"
          >
            All Products
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id || cat.slug}
              to={`/products?category=${encodeURIComponent(cat.slug)}`}
              onClick={() => setMobileMenuOpen(false)}
              className="py-sm font-body text-body-md text-text-secondary"
            >
              {cat.name}
            </Link>
          ))}
          <div className="border-t border-border my-xs" />
          <Link
            to="/track"
            onClick={() => setMobileMenuOpen(false)}
            className="py-sm font-label text-label-md text-accent flex items-center gap-xs"
          >
            <Truck className="w-4 h-4" strokeWidth={1.75} />
            <span>Track Shipment</span>
          </Link>
          {isCustomer && (
            <>
              <Link
                to="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="py-sm font-label text-label-md text-text-primary"
              >
                My Account
              </Link>
              <Link
                to="/account/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="py-sm font-label text-label-md text-text-primary"
              >
                My Orders
              </Link>
            </>
          )}
        </div>
      )}

      {/* Secondary Category Navigation */}
      <nav aria-label="Product categories" className="hidden sm:block bg-surface border-t border-border">
        <div className="max-w-[1360px] mx-auto px-lg lg:px-xl h-11 flex items-center justify-between gap-lg overflow-x-auto">
          <div className="flex items-center gap-lg shrink-0">
            <NavLink
              to="/products"
              end
              className={({ isActive }) =>
                `font-label text-label-md h-11 flex items-center whitespace-nowrap border-b-2 transition-colors duration-state-change ${
                  isActive && !selectedCategory
                    ? 'text-accent border-accent'
                    : 'text-text-secondary border-transparent hover:text-text-primary'
                }`
              }
            >
              All Products
            </NavLink>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug
              return (
                <Link
                  key={cat.id || cat.slug}
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className={`font-label text-label-md h-11 flex items-center whitespace-nowrap border-b-2 transition-colors duration-state-change ${
                    active
                      ? 'text-accent border-accent'
                      : 'text-text-secondary border-transparent hover:text-text-primary'
                  }`}
                >
                  {cat.name}
                </Link>
              )
            })}
          </div>
          <Link
            to="/track"
            className="inline-flex items-center gap-xs font-label text-label-md text-text-primary hover:text-accent shrink-0 whitespace-nowrap"
          >
            <Truck className="w-4 h-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            <span>Track Shipment</span>
          </Link>
        </div>
      </nav>
    </header>
  )
}
