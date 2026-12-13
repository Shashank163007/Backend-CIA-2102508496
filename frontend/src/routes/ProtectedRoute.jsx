import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { PageSkeleton } from '../components/common/LoadingSkeleton.jsx'
import { AlertBanner } from '../components/common/AlertBanner.jsx'
import { ForbiddenPage } from '../pages/public/ForbiddenPage.jsx'

export function ProtectedRoute({ children, requiredRole = null }) {
  const { isAuthenticated, loading, role, isSuspended, profileError, refreshProfile, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="max-w-[1360px] mx-auto px-lg lg:px-xl py-xl">
        <PageSkeleton />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (isSuspended) {
    return (
      <ForbiddenPage
        title="Account suspended"
        description="Your account is currently suspended. Contact a Shopsted administrator for assistance."
        onSignOut={signOut}
      />
    )
  }

  if (profileError && !role) {
    return (
      <div className="max-w-xl mx-auto px-lg py-2xl">
        <AlertBanner
          variant="error"
          title="Unable to verify account profile"
          message={profileError.message || 'Could not retrieve your authoritative account role from /api/v1/me.'}
          actionLabel="Retry"
          onAction={refreshProfile}
        />
      </div>
    )
  }

  if (requiredRole && role !== requiredRole) {
    return <ForbiddenPage />
  }

  return children
}
