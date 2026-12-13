import { BrandLogo } from '../common/BrandLogo.jsx'
import { AlertBanner } from '../common/AlertBanner.jsx'
import { useAuth } from '../../hooks/useAuth.js'

export function AuthCard({ title, subtitle, children, footer }) {
  const { isConfigured } = useAuth()

  return (
    <div className="max-w-md w-full mx-auto px-lg py-2xl">
      <div className="bg-surface border border-border rounded-lg p-xl lg:p-2xl flex flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <div className="mb-xs">
            <BrandLogo to="/" compact />
          </div>
          <h1 className="font-headline text-headline-lg text-text-primary">{title}</h1>
          {subtitle && <p className="font-body text-body-sm text-text-secondary">{subtitle}</p>}
        </div>

        {!isConfigured && (
          <AlertBanner
            variant="warning"
            title="Supabase Auth not configured"
            message="Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env to enable live authentication."
          />
        )}

        {children}

        {footer && <div className="border-t border-border pt-md">{footer}</div>}
      </div>
    </div>
  )
}
