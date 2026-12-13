import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { AuthCard } from '../../components/forms/AuthCard.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { supabase } from '../../config/supabase.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function LoginPage() {
  useDocumentTitle('Sign In')
  const navigate = useNavigate()
  const location = useLocation()
  const { isConfigured, refreshProfile } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [needsVerification, setNeedsVerification] = useState(false)

  const returnTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : null

  async function handleSubmit(e) {
    e.preventDefault()
    if (!supabase || !isConfigured) {
      setErrorMsg('Supabase client is not configured yet.')
      return
    }
    setSubmitting(true)
    setErrorMsg('')
    setNeedsVerification(false)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        const lower = (error.message || '').toLowerCase()
        if (lower.includes('not confirmed') || lower.includes('confirm')) {
          setNeedsVerification(true)
          setErrorMsg('Please verify your email address before signing in.')
        } else {
          setErrorMsg('Invalid email or password. Please check your credentials and try again.')
        }
        return
      }

      if (!data?.session) {
        setErrorMsg('Unable to start session. Please verify your email and try again.')
        return
      }

      const me = await refreshProfile()
      if (me?.role === 'admin') {
        navigate(returnTo && returnTo.startsWith('/admin') ? returnTo : '/admin', { replace: true })
      } else {
        navigate(returnTo && !returnTo.startsWith('/admin') ? returnTo : '/account', { replace: true })
      }
    } catch {
      setErrorMsg('Unable to complete sign-in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Sign in to Shopsted"
      subtitle="Access your orders, saved addresses, and shipment tracking."
      footer={
        <p className="font-body text-body-sm text-text-secondary text-center">
          New to Shopsted?{' '}
          <Link to="/register" className="font-label text-accent hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      {errorMsg && (
        <AlertBanner
          variant="error"
          title="Sign in failed"
          message={errorMsg}
          actionLabel={needsVerification ? 'Verify email' : undefined}
          onAction={
            needsVerification
              ? () => navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`)
              : undefined
          }
        />
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <label htmlFor="login-email" className="font-label text-label-md text-text-primary">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="font-label text-label-md text-text-primary">
              Password
            </label>
            <Link to="/forgot-password" className="font-label text-label-sm text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 pl-md pr-10 rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-xs text-text-muted hover:text-text-primary"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !isConfigured}
          className="h-10 mt-xs rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthCard>
  )
}
