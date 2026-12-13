import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthCard } from '../../components/forms/AuthCard.jsx'
import { OtpInput } from '../../components/forms/OtpInput.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { supabase } from '../../config/supabase.js'
import { isCompleteOtp, OTP_LENGTH } from '../../config/env.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function ResetPasswordPage() {
  useDocumentTitle('Set New Password')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isConfigured, recoveryMode, session, setRecoveryMode, refreshProfile } = useAuth()
  const { notify } = useToast()

  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const hasActiveRecoverySession = Boolean(recoveryMode || session?.access_token)
  const needsCode = !hasActiveRecoverySession && (!email.trim() || !isCompleteOtp(otp))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!supabase || !isConfigured) {
      setErrorMsg('Supabase client is not configured yet.')
      return
    }
    if (password.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    if (needsCode) {
      setErrorMsg(`Enter your email and ${OTP_LENGTH}-digit recovery code.`)
      return
    }
    setSubmitting(true)
    setErrorMsg('')
    try {
      if (!hasActiveRecoverySession) {
        const { error: otpErr } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp.trim(),
          type: 'recovery',
        })
        if (otpErr) {
          setErrorMsg(otpErr.message || 'Invalid or expired recovery code.')
          return
        }
      }

      const { error: updateErr } = await supabase.auth.updateUser({ password })
      if (updateErr) {
        setErrorMsg(updateErr.message || 'Could not update password.')
        return
      }

      setRecoveryMode(false)
      const me = await refreshProfile()
      notify({
        title: 'Password updated',
        message: 'Your password has been reset successfully.',
        variant: 'success',
      })
      navigate(me?.role === 'admin' ? '/admin' : '/account', { replace: true })
    } catch {
      setErrorMsg('Unable to reset password. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Choose a new password"
      subtitle={
        hasActiveRecoverySession
          ? 'Enter your new password below.'
          : `Enter the ${OTP_LENGTH}-digit recovery code from your email and set a new password.`
      }
      footer={
        <p className="font-body text-body-sm text-text-secondary text-center">
          <Link to="/login" className="font-label text-accent hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      {errorMsg && <AlertBanner variant="error" title="Reset failed" message={errorMsg} />}

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        {!hasActiveRecoverySession && (
          <>
            <div className="flex flex-col gap-xs">
              <label htmlFor="reset-email" className="font-label text-label-md text-text-primary">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-primary">Recovery code</span>
              <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
              <p className="font-body text-body-sm text-text-muted">
                Paste or enter the {OTP_LENGTH}-digit recovery code from your email.
              </p>
            </div>
          </>
        )}

        <div className="flex flex-col gap-xs">
          <label htmlFor="reset-password" className="font-label text-label-md text-text-primary">
            New password
          </label>
          <input
            id="reset-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="reset-confirm" className="font-label text-label-md text-text-primary">
            Confirm new password
          </label>
          <input
            id="reset-confirm"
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
          disabled={submitting || !isConfigured || needsCode}
          className="h-10 mt-xs rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
        >
          {submitting ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </AuthCard>
  )
}
