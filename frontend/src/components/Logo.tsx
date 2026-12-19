interface Props {
  className?: string
}

/** The QuillVerge mark: four research fields converging on a pen nib. Same art as public/favicon.svg. */
export function Logo({ className = 'h-8 w-8' }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qv-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4c6ef5" />
          <stop offset="1" stopColor="#1e2a5a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#qv-logo-bg)" />
      <g strokeWidth="3.5" strokeLinecap="round">
        <path d="M12 13 L32 40" stroke="#ffa94d" />
        <path d="M25 9 L32 40" stroke="#69db7c" />
        <path d="M39 9 L32 40" stroke="#74c0fc" />
        <path d="M52 13 L32 40" stroke="#f783ac" />
      </g>
      <path d="M32 56 L22 38 Q22 30 32 27 Q42 30 42 38 Z" fill="#fff" />
      <path d="M32 55 L32 39" stroke="#1e2a5a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="32" cy="36.5" r="2.6" fill="#1e2a5a" />
    </svg>
  )
}
