import { useState } from 'react'
import { AlertBanner } from '../common/AlertBanner.jsx'

export function AddressForm({ initial = null, onSubmit, onCancel, submitLabel = 'Save address' }) {
  const [recipientName, setRecipientName] = useState(initial?.recipientName || '')
  const [phone, setPhone] = useState(initial?.phone || '')
  const [line1, setLine1] = useState(initial?.line1 || '')
  const [line2, setLine2] = useState(initial?.line2 || '')
  const [city, setCity] = useState(initial?.city || '')
  const [stateName, setStateName] = useState(initial?.state || '')
  const [postalCode, setPostalCode] = useState(initial?.postalCode || '')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const normalizedPhone = phone.replace(/[\s()-]/g, '')
    if (!/^[0-9]{6}$/.test(postalCode.trim())) {
      setErrorMsg('Postal code must be a valid 6-digit Indian PIN code.')
      return
    }
    if (!/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {
      setErrorMsg('Phone number must contain 7 to 15 digits (optional leading +).')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      await onSubmit({
        recipientName: recipientName.trim(),
        phone: normalizedPhone,
        line1: line1.trim(),
        line2: line2.trim() || null,
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
      })
    } catch (err) {
      setErrorMsg(err.message || 'Could not save address.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-md">
      {errorMsg && <AlertBanner variant="error" title="Address error" message={errorMsg} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
        <div className="flex flex-col gap-xs">
          <label htmlFor="addr-name" className="font-label text-label-sm text-text-primary">
            Recipient name
          </label>
          <input
            id="addr-name"
            type="text"
            required
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="addr-phone" className="font-label text-label-sm text-text-primary">
            Phone number
          </label>
          <input
            id="addr-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9845012345"
            className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div className="flex flex-col gap-xs">
        <label htmlFor="addr-line1" className="font-label text-label-sm text-text-primary">
          Address line 1
        </label>
        <input
          id="addr-line1"
          type="text"
          required
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
          placeholder="House/Flat no., Street, Locality"
          className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="flex flex-col gap-xs">
        <label htmlFor="addr-line2" className="font-label text-label-sm text-text-primary">
          Address line 2 (optional)
        </label>
        <input
          id="addr-line2"
          type="text"
          value={line2}
          onChange={(e) => setLine2(e.target.value)}
          placeholder="Landmark, Apartment, Floor"
          className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        <div className="flex flex-col gap-xs">
          <label htmlFor="addr-city" className="font-label text-label-sm text-text-primary">
            City
          </label>
          <input
            id="addr-city"
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="addr-state" className="font-label text-label-sm text-text-primary">
            State
          </label>
          <input
            id="addr-state"
            type="text"
            required
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="h-9 px-md rounded-md border border-border bg-surface text-body-sm text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="addr-pin" className="font-label text-label-sm text-text-primary">
            PIN code (6 digits)
          </label>
          <input
            id="addr-pin"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="560001"
            className="h-9 px-md rounded-md border border-border bg-surface font-mono text-mono-sm text-text-primary tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-sm pt-xs">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="h-9 px-md rounded-md border border-border bg-surface hover:bg-surface-subtle font-label text-label-sm text-text-primary"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="h-9 px-lg rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm disabled:opacity-50"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
