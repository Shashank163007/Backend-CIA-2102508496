import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Truck, Banknote, RefreshCw } from 'lucide-react'
import { addressService } from '../../services/addressService.js'
import { checkoutService } from '../../services/checkoutService.js'
import { useCart } from '../../hooks/useCart.js'
import { useToast } from '../../hooks/useToast.js'
import { AddressForm } from '../../components/cart/AddressForm.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { EmptyState } from '../../components/common/EmptyState.jsx'
import { PageSkeleton } from '../../components/common/LoadingSkeleton.jsx'
import { formatInrFromPaise, formatIstDate } from '../../utils/formatters.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function CheckoutPage() {
  useDocumentTitle('Checkout')
  const navigate = useNavigate()
  const { items, loading: cartLoading, clearLocalCart, refreshCart } = useCart()
  const { notify } = useToast()

  const [addresses, setAddresses] = useState([])
  const [loadingAddresses, setLoadingAddresses] = useState(true)
  const [addressError, setAddressError] = useState(null)
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [showNewAddressForm, setShowNewAddressForm] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)

  const [deliveryType, setDeliveryType] = useState('standard')
  const [quote, setQuote] = useState(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState(null)

  // Stable idempotency key for current checkout attempt; retained across retries.
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey())
  const [placingOrder, setPlacingOrder] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const loadAddresses = useCallback(async () => {
    setLoadingAddresses(true)
    setAddressError(null)
    try {
      const list = await addressService.getAddresses()
      setAddresses(list)
      setSelectedAddressId((prev) => {
        if (prev && list.some((a) => a.id === prev)) return prev
        return list[0]?.id || ''
      })
      if (list.length === 0) {
        setShowNewAddressForm(true)
      }
    } catch (err) {
      setAddressError(err)
    } finally {
      setLoadingAddresses(false)
    }
  }, [])

  useEffect(() => {
    loadAddresses()
  }, [loadAddresses])

  const fetchQuote = useCallback(async (addrId, delType) => {
    if (!addrId || items.length === 0) {
      setQuote(null)
      setQuoteError(null)
      return
    }
    setQuoteLoading(true)
    setQuoteError(null)
    try {
      const data = await checkoutService.getQuote({
        addressId: addrId,
        deliveryType: delType,
      })
      setQuote(data)
    } catch (err) {
      setQuote(null)
      setQuoteError(err)
    } finally {
      setQuoteLoading(false)
    }
  }, [items.length])

  useEffect(() => {
    if (selectedAddressId && items.length > 0) {
      fetchQuote(selectedAddressId, deliveryType)
    }
  }, [selectedAddressId, deliveryType, items.length, fetchQuote])

  function handleSelectAddress(id) {
    if (id !== selectedAddressId) {
      setSelectedAddressId(id)
      setIdempotencyKey(createIdempotencyKey())
      setSubmitError(null)
    }
  }

  function handleSelectDeliveryType(type) {
    if (type !== deliveryType) {
      setDeliveryType(type)
      setIdempotencyKey(createIdempotencyKey())
      setSubmitError(null)
    }
  }

  async function handleCreateAddress(payload) {
    const created = await addressService.createAddress(payload)
    setAddresses((prev) => [created, ...prev])
    setSelectedAddressId(created.id)
    setIdempotencyKey(createIdempotencyKey())
    setShowNewAddressForm(false)
    notify({ title: 'Address saved', variant: 'success' })
  }

  async function handleUpdateAddress(payload) {
    const updated = await addressService.updateAddress(editingAddress.id, payload)
    setAddresses((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
    setEditingAddress(null)
    setIdempotencyKey(createIdempotencyKey())
    notify({ title: 'Address updated', variant: 'success' })
  }

  async function handleDeleteAddress(id) {
    try {
      await addressService.deleteAddress(id)
      const remaining = addresses.filter((a) => a.id !== id)
      setAddresses(remaining)
      if (selectedAddressId === id) {
        setSelectedAddressId(remaining[0]?.id || '')
        setIdempotencyKey(createIdempotencyKey())
      }
      notify({ title: 'Address deleted', variant: 'info' })
    } catch (err) {
      notify({ title: 'Could not delete address', message: err.message, variant: 'error' })
    }
  }

  async function handlePlaceOrder() {
    if (!selectedAddressId || !quote || !quote.available || placingOrder) return
    setPlacingOrder(true)
    setSubmitError(null)
    try {
      const order = await checkoutService.placeOrder({
        addressId: selectedAddressId,
        deliveryType,
        paymentMethod: 'cod',
        expectedTotalPaise: quote.totalPaise,
        idempotencyKey,
      })
      clearLocalCart()
      notify({
        title: 'Order placed',
        message: `Order ${order.orderNumber} confirmed.`,
        variant: 'success',
      })
      navigate(`/orders/${encodeURIComponent(order.id)}/confirmation`, {
        replace: true,
        state: { order },
      })
    } catch (err) {
      setSubmitError(err)
      // On 409 conflict (price changed or stock conflict), refresh cart & quote and mint fresh key
      if (err.status === 409) {
        await refreshCart()
        await fetchQuote(selectedAddressId, deliveryType)
        setIdempotencyKey(createIdempotencyKey())
      }
    } finally {
      setPlacingOrder(false)
    }
  }

  if (cartLoading || loadingAddresses) {
    return (
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
        <PageSkeleton />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-lg py-2xl">
        <EmptyState
          title="No items in cart"
          description="Your shopping cart is empty. Add items before checking out."
          actionLabel="Browse catalogue"
          actionTo="/products"
        />
      </div>
    )
  }

  return (
    <div className="max-w-[1360px] w-full mx-auto px-lg lg:px-xl py-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md mb-xl pb-lg border-b border-border">
        <div>
          <h1 className="font-headline text-headline-lg text-text-primary">Checkout</h1>
          <p className="font-body text-body-sm text-text-secondary">
            Select a delivery address, choose shipping speed, and review your authoritative Cash on Delivery quote.
          </p>
        </div>
        <Link to="/cart" className="font-label text-label-md text-accent hover:underline">
          Back to cart
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        {/* Left Column: Address, Delivery Speed, Payment */}
        <div className="lg:col-span-7 flex flex-col gap-xl">
          {/* Step 1: Delivery Address */}
          <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <div className="flex items-center justify-between border-b border-border pb-md">
              <h2 className="font-headline text-headline-md text-text-primary">
                1. Delivery address
              </h2>
              {!showNewAddressForm && !editingAddress && (
                <button
                  type="button"
                  onClick={() => setShowNewAddressForm(true)}
                  className="inline-flex items-center gap-xs h-8 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Add address</span>
                </button>
              )}
            </div>

            {addressError && (
              <AlertBanner
                variant="error"
                title="Unable to load saved addresses"
                message={addressError.message}
                actionLabel="Retry"
                onAction={loadAddresses}
              />
            )}

            {showNewAddressForm && (
              <div className="p-lg rounded-md bg-surface-subtle border border-border">
                <h3 className="font-headline text-headline-sm text-text-primary mb-md">
                  New delivery address
                </h3>
                <AddressForm
                  onSubmit={handleCreateAddress}
                  onCancel={addresses.length > 0 ? () => setShowNewAddressForm(false) : undefined}
                  submitLabel="Save & select address"
                />
              </div>
            )}

            {editingAddress && (
              <div className="p-lg rounded-md bg-surface-subtle border border-border">
                <h3 className="font-headline text-headline-sm text-text-primary mb-md">
                  Edit address
                </h3>
                <AddressForm
                  initial={editingAddress}
                  onSubmit={handleUpdateAddress}
                  onCancel={() => setEditingAddress(null)}
                  submitLabel="Update address"
                />
              </div>
            )}

            {addresses.length > 0 && !editingAddress && (
              <div className="grid grid-cols-1 gap-md">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId
                  return (
                    <div
                      key={addr.id}
                      className={`border rounded-md p-lg transition-colors duration-state-change ${
                        selected ? 'border-primary bg-accent-light' : 'border-border bg-surface'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-md">
                        <label className="flex items-start gap-sm cursor-pointer flex-1">
                          <input
                            type="radio"
                            name="delivery-address"
                            checked={selected}
                            onChange={() => handleSelectAddress(addr.id)}
                            className="mt-1 border-border-strong text-accent focus:ring-accent"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md text-text-primary">
                              {addr.recipientName}
                            </span>
                            <span className="font-body text-body-sm text-text-secondary">
                              {addr.line1}
                              {addr.line2 ? `, ${addr.line2}` : ''}
                            </span>
                            <span className="font-body text-body-sm text-text-secondary">
                              {addr.city}, {addr.state} —{' '}
                              <span className="font-mono text-mono-sm tabular-nums">
                                {addr.postalCode}
                              </span>
                            </span>
                            <span className="font-mono text-mono-sm text-text-muted tabular-nums">
                              Phone: {addr.phone}
                            </span>
                          </div>
                        </label>

                        <div className="flex items-center gap-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewAddressForm(false)
                              setEditingAddress(addr)
                            }}
                            aria-label={`Edit address for ${addr.recipientName}`}
                            className="p-xs rounded-md text-text-secondary hover:text-text-primary hover:bg-surface"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            aria-label={`Delete address for ${addr.recipientName}`}
                            className="p-xs rounded-md text-text-secondary hover:text-error hover:bg-error-bg"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Step 2: Delivery Speed */}
          <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              2. Delivery method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <label
                className={`border rounded-md p-lg flex items-start gap-sm cursor-pointer ${
                  deliveryType === 'standard' ? 'border-primary bg-accent-light' : 'border-border'
                }`}
              >
                <input
                  type="radio"
                  name="delivery-type"
                  checked={deliveryType === 'standard'}
                  onChange={() => handleSelectDeliveryType('standard')}
                  className="mt-1 border-border-strong text-accent focus:ring-accent"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-text-primary">Standard Delivery</span>
                    <span className="font-mono text-mono-sm text-text-primary tabular-nums">₹49</span>
                  </div>
                  <p className="font-body text-body-sm text-text-secondary mt-0.5">
                    Estimated 5 calendar days
                  </p>
                </div>
              </label>

              <label
                className={`border rounded-md p-lg flex items-start gap-sm cursor-pointer ${
                  deliveryType === 'express' ? 'border-primary bg-accent-light' : 'border-border'
                }`}
              >
                <input
                  type="radio"
                  name="delivery-type"
                  checked={deliveryType === 'express'}
                  onChange={() => handleSelectDeliveryType('express')}
                  className="mt-1 border-border-strong text-accent focus:ring-accent"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-text-primary">Express Delivery</span>
                    <span className="font-mono text-mono-sm text-text-primary tabular-nums">₹99</span>
                  </div>
                  <p className="font-body text-body-sm text-text-secondary mt-0.5">
                    Estimated 2 calendar days
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Step 3: Payment Method (COD only) */}
          <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md text-text-primary border-b border-border pb-md">
              3. Payment method
            </h2>
            <div className="border border-primary bg-surface-subtle rounded-md p-lg flex items-start gap-md">
              <Banknote className="w-5 h-5 text-accent mt-0.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div>
                <p className="font-label text-label-md text-text-primary">Cash on Delivery (COD)</p>
                <p className="font-body text-body-sm text-text-secondary mt-0.5">
                  Pay the order total directly at doorstep delivery. No online card or gateway charges.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Authoritative Quote & Place Order */}
        <aside className="lg:col-span-5 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
          <div className="flex items-center justify-between border-b border-border pb-md">
            <h2 className="font-headline text-headline-md text-text-primary">
              Order review &amp; quote
            </h2>
            {selectedAddressId && (
              <button
                type="button"
                onClick={() => fetchQuote(selectedAddressId, deliveryType)}
                disabled={quoteLoading}
                className="inline-flex items-center gap-xs font-label text-label-sm text-text-secondary hover:text-text-primary"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${quoteLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            )}
          </div>

          {!selectedAddressId && (
            <AlertBanner
              variant="info"
              title="Delivery address required"
              message="Save and select a delivery address to retrieve your checkout quote."
            />
          )}

          {quoteError && (
            <AlertBanner
              variant="error"
              title="Checkout quote unavailable"
              message={quoteError.message}
              actionLabel="Retry quote"
              onAction={() => fetchQuote(selectedAddressId, deliveryType)}
            />
          )}

          {submitError && (
            <AlertBanner
              variant="error"
              title={submitError.status === 409 ? 'Order conflict — please review' : 'Order placement failed'}
              message={submitError.message}
            />
          )}

          {quoteLoading ? (
            <div className="py-lg text-center font-body text-body-sm text-text-muted">
              Calculating authoritative totals from server...
            </div>
          ) : quote ? (
            <>
              <div className="divide-y divide-border border-b border-border">
                {(quote.items || items).map((line) => (
                  <div key={line.productId || line.id} className="py-sm flex justify-between gap-md">
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-text-primary truncate">{line.name}</p>
                      <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                        Qty: {line.quantity} × {formatInrFromPaise(line.pricePaise)}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-text-primary tabular-nums shrink-0">
                      {formatInrFromPaise(Number(line.pricePaise) * Number(line.quantity))}
                    </span>
                  </div>
                ))}
              </div>

              {quote.available === false && (
                <AlertBanner
                  variant="error"
                  title="Insufficient warehouse stock"
                  message="One or more items in your cart are unavailable in a single warehouse."
                />
              )}

              <div className="flex flex-col gap-sm">
                <div className="flex justify-between font-body text-body-md">
                  <span className="text-text-secondary">Subtotal</span>
                  <span className="font-mono text-mono-md text-text-primary tabular-nums">
                    {formatInrFromPaise(quote.subtotalPaise)}
                  </span>
                </div>
                <div className="flex justify-between font-body text-body-md">
                  <span className="text-text-secondary">Shipping ({deliveryType})</span>
                  <span className="font-mono text-mono-md text-text-primary tabular-nums">
                    {formatInrFromPaise(quote.shippingPaise)}
                  </span>
                </div>
                <div className="border-t border-border pt-sm flex justify-between items-baseline">
                  <span className="font-headline text-headline-sm text-text-primary">Total (COD)</span>
                  <span className="font-headline text-headline-md text-text-primary tabular-nums">
                    {formatInrFromPaise(quote.totalPaise)}
                  </span>
                </div>
              </div>

              {quote.estimatedDelivery && (
                <div className="bg-surface-subtle border border-border rounded-md p-md flex items-center gap-sm">
                  <Truck className="w-4 h-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-body text-body-sm text-text-secondary">
                    Estimated delivery:{' '}
                    <strong className="font-label text-text-primary">
                      {formatIstDate(quote.estimatedDelivery)}
                    </strong>
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!selectedAddressId || !quote.available || placingOrder || quoteLoading}
                onClick={handlePlaceOrder}
                className="h-11 rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
              >
                {placingOrder ? 'Placing order...' : 'Place COD order'}
              </button>

              <p className="font-mono text-mono-sm text-text-muted text-center">
                Idempotency key protected · Safe retry
              </p>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
