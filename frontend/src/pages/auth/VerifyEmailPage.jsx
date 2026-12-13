import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthCard } from '../../components/forms/AuthCard.jsx'
import { OtpInput } from '../../components/forms/OtpInput.jsx'
import { AlertBanner } from '../../components/common/AlertBanner.jsx'
import { supabase } from '../../config/supabase.js'
import { isCompleteOtp, OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '../../config/env.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'

export function VerifyEmailPage() {
  useDocumentTitle('Verify Email')
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { isConfigured, refreshProfile } = useAuth()
  const { notify } = useToast()

  const initialEmail = location.state?.email || searchParams.get('email') || ''
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(initialEmail ? RESEND_COOLDOWN_SECONDS : 0)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function handleVerify(e) {
    e.preventDefault()
    if (!supabase || !isConfigured) {
      setErrorMsg('Supabase client is not configured yet.')
      return
    }
    if (!email.trim()) {
      setErrorMsg('Please enter your registered email address.')
      return
    }
    if (!isCompleteOtp(otp)) {
      setErrorMsg(`Please enter the ${OTP_LENGTH}-digit verification code sent to your email.`)
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    setInfoMsg('')
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: 'signup',
      })

      if (error || !data?.session) {
        setErrorMsg(error?.code === 'otp_expired'
          ? 'This code is invalid or expired. Use the latest signup code. If you already verified your email, sign in instead.'
          : error?.message || 'Invalid or expired verification code. Please check and try again.')
        return
      }

      const me = await refreshProfile()
      notify({
        title: 'Email verified',
        message: 'Your Shopsted account is active.',
        variant: 'success',
      })

      if (me?.role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate('/account', { replace: true })
      }
    } catch {
      setErrorMsg('Unable to verify code. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (!supabase || !isConfigured || cooldown > 0 || !email.trim()) return
    setResending(true)
    setErrorMsg('')
    setInfoMsg('')
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      })
      if (error) {
        setErrorMsg(error.message || 'Unable to resend verification email.')
        return
      }
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setOtp('')
      setInfoMsg('If your email still needs verification, check your inbox and spam folder for the latest code.')
    } catch {
      setErrorMsg('Unable to resend verification code.')
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard
      title="Verify your email"
      subtitle={`If your email needs verification, enter the latest ${OTP_LENGTH}-digit signup code. Already verified? Sign in instead.`}
      footer={
        <p className="font-body text-body-sm text-text-secondary text-center">
          <Link to="/login" className="font-label text-accent hover:underline">
            Sign in
          </Link>
          {' · '}
          <Link to="/forgot-password" className="font-label text-accent hover:underline">
            Forgot password?
          </Link>
        </p>
      }
    >
      {errorMsg && <AlertBanner variant="error" title="Verification failed" message={errorMsg} />}
      {infoMsg && <AlertBanner variant="info" title="Resend requested" message={infoMsg} />}

      <form onSubmit={handleVerify} className="flex flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <label htmlFor="verify-email" className="font-label text-label-md text-text-primary">
            Email address
          </label>
          <input
            id="verify-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 px-md rounded-md border border-border bg-surface text-body-md text-text-primary focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-primary">Verification code</span>
          <OtpInput value={otp} onChange={setOtp} disabled={submitting || resending} />
          <p className="font-body text-body-sm text-text-muted">
            Paste or enter the {OTP_LENGTH}-digit code from your confirmation email.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting || resending || !isConfigured || !email.trim() || !isCompleteOtp(otp)}
          className="h-10 mt-xs rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50 font-label text-label-lg transition-colors duration-state-change"
        >
          {submitting ? 'Verifying...' : 'Verify email'}
        </button>

        <div className="flex items-center justify-between pt-xs">
          <span className="font-body text-body-sm text-text-muted">Didn&apos;t receive a code?</span>
          <button
            type="button"
            disabled={resending || cooldown > 0 || !email.trim() || !isConfigured}
            onClick={handleResend}
            className="font-label text-label-sm text-accent hover:underline disabled:text-text-muted disabled:no-underline tabular-nums"
          >
            {resending
              ? 'Sending...'
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : 'Resend code'}
          </button>
        </div>
      </form>
    </AuthCard>
  )
}
