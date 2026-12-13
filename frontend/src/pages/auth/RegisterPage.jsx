import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthCard } from '../../components/forms/AuthCard.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { supabase } from '../../config/supabase.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function RegisterPage() {
  useDocumentTitle('Create Account')
  const navigate = useNavigate()
  const { isConfigured } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!supabase || !isConfigured) {
      setErrorMsg('Supabase client is not configured yet.')
      return
    }
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).')
      return
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      const cleanedEmail = email.trim()
      const { error } = await supabase.auth.signUp({
        email: cleanedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      })

      // Supabase may mask a duplicate as a successful signup with no identities.
      // Use the same neutral next step for both responses to protect account privacy.
      const duplicate = ['user_already_exists', 'email_exists'].includes(error?.code)
        || (!error?.code && /^user already registered\.?$/i.test(error?.message || ''))
      if (error && !duplicate) {
        setErrorMsg(error.message || 'Could not create account. Please try again.')
        return
      }

      navigate(`/verify-email?email=${encodeURIComponent(cleanedEmail)}`, {
        state: { email: cleanedEmail },
      })
    } catch {
      setErrorMsg('Unable to register right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Register as a Shopsted customer to place COD orders and track deliveries."
      footer={
        <p className="font-body text-body-sm text-text-secondary text-center">
          Already have an account?{' '}
          <Link to="/login" className="font-label text-accent hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      {errorMsg && <AlertBanner variant="error" title="Registration error" message={errorMsg} />}

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <label htmlFor="reg-name" className="font-label text-label-md text-text-primary">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Rohan Mehta"
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="reg-email" className="font-label text-label-md text-text-primary">
            Email address
          </label>
          <input
            id="reg-email"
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
          <label htmlFor="reg-password" className="font-label text-label-md text-text-primary">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="reg-confirm" className="font-label text-label-md text-text-primary">
            Confirm password
          </label>
          <input
            id="reg-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !isConfigured}
          className="h-10 mt-xs rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  )
}
