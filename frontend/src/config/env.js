const rawApiBase = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1')
).trim()

export const API_BASE_URL = rawApiBase.replace(/\/+$/, '')
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim()
export const SUPABASE_PUBLISHABLE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)
export const OTP_LENGTH = Number(import.meta.env.VITE_OTP_LENGTH || 8)
export const isCompleteOtp = (value) => value.length === OTP_LENGTH && /^\d+$/.test(value)
export const RESEND_COOLDOWN_SECONDS = 60
