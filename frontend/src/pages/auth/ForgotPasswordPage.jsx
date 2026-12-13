import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard } from '../../components/forms/AuthCard.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { supabase } from '../../config/supabase.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password')
  const { isConfigured } = useAuth()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!supabase || !isConfigured) {
      setErrorMsg('Supabase client is not configured yet.')
      return
    }
    setSubmitting(true)
    setErrorMsg('')
    try {
      const cleaned = email.trim()
      const { error } = await supabase.auth.resetPasswordForEmail(cleaned, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) {
        setErrorMsg(error.message || 'Unable to initiate password recovery.')
        return
      }
      setSent(true)
    } catch {
      setErrorMsg('Unable to send recovery email. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your account email to receive a password recovery code or reset link."
      footer={
        <p className="font-body text-body-sm text-text-secondary text-center">
          Remembered your password?{' '}
          <Link to="/login" className="font-label text-accent hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      {errorMsg && <AlertBanner variant="error" title="Recovery error" message={errorMsg} />}

      {sent ? (
        <div className="flex flex-col gap-md">
          <AlertBanner
            variant="success"
            title="Check your inbox"
            message="If an account exists for that email address, recovery instructions have been sent."
          />
          <Link
            to={`/reset-password?email=${encodeURIComponent(email.trim())}`}
            className="h-10 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md inline-flex items-center justify-center"
          >
            Enter recovery code
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="forgot-email" className="font-label text-label-md text-text-primary">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="h-10 mt-xs rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
          >
            {submitting ? 'Sending...' : 'Send recovery email'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
