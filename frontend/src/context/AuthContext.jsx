import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './contexts.js'
import { supabase } from '../config/supabase.js'
import { isSupabaseConfigured } from '../config/env.js'
import { profileService } from '../services/profileService.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState(null)
  const [recoveryMode, setRecoveryMode] = useState(false)

  const fetchProfile = useCallback(async (activeSession) => {
    if (!activeSession?.access_token) {
      setProfile(null)
      setProfileError(null)
      return null
    }
    try {
      const me = await profileService.getMe()
      setProfile(me)
      setProfileError(null)
      return me
    } catch (err) {
      setProfile(null)
      setProfileError(err)
      return null
    }
  }, [])

  useEffect(() => {
    let mounted = true

    if (!supabase) {
      setLoading(false)
      return () => {
        mounted = false
      }
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return
        const initialSession = data?.session || null
        setSession(initialSession)
        if (initialSession) {
          await fetchProfile(initialSession)
        }
        if (mounted) setLoading(false)
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
      }
      setSession(nextSession)
      if (nextSession) {
        await fetchProfile(nextSession)
      } else {
        setProfile(null)
        setProfileError(null)
        setRecoveryMode(false)
      }
      if (mounted) setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const refreshProfile = useCallback(async () => {
    if (!supabase) return null
    const { data } = await supabase.auth.getSession()
    const activeSession = data?.session || null
    setSession(activeSession)
    return fetchProfile(activeSession)
  }, [fetchProfile])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setProfile(null)
    setProfileError(null)
    setRecoveryMode(false)
  }, [])

  const value = useMemo(() => {
    const isAuthenticated = Boolean(session?.user)
    const role = profile?.role || null
    const accountStatus = profile?.accountStatus || null
    return {
      isConfigured: isSupabaseConfigured,
      session,
      user: session?.user || null,
      profile,
      role,
      accountStatus,
      loading,
      profileError,
      recoveryMode,
      setRecoveryMode,
      isAuthenticated,
      isAdmin: isAuthenticated && role === 'admin',
      isCustomer: isAuthenticated && role === 'customer',
      isSuspended: accountStatus === 'suspended' || profileError?.status === 403,
      refreshProfile,
      signOut,
    }
  }, [session, profile, loading, profileError, recoveryMode, refreshProfile, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
