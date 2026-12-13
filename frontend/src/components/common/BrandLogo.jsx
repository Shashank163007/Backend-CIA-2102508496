import { Link } from 'react-router-dom'

export function BrandLogo({ to = '/', compact = false, badge = null }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-md shrink-0"
    >
      <svg
        width={compact ? 22 : 24}
        height={compact ? 22 : 24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2.5" y="7" width="19" height="14.5" rx="3" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
        <path
          d="M8 7V5.5C8 3.84315 9.34315 2.5 11 2.5H13C14.6569 2.5 16 3.84315 16 5.5V7"
          stroke="#18181B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M2.5 12H21.5" stroke="#18181B" strokeWidth="1.5" />
        <rect x="14" y="14.5" width="4.5" height="4" rx="1" fill="#C2410C" />
      </svg>
      <span
        className={`font-headline ${
          compact ? 'text-headline-sm' : 'text-headline-md'
        } text-text-primary tracking-tight`}
      >
        Shopsted
      </span>
      {badge && (
        <span className="font-mono text-mono-sm px-xs py-0.5 rounded bg-surface-subtle border border-border text-text-secondary">
          {badge}
        </span>
      )}
    </Link>
  )
}
