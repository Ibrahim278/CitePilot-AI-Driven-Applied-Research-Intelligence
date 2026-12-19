interface Props {
  value: number
  /** When set, the stars are buttons that pick a rating. */
  onChange?: (rating: number) => void
  size?: 'sm' | 'lg'
}

export function Stars({ value, onChange, size = 'sm' }: Props) {
  const cls = size === 'lg' ? 'text-2xl' : 'text-sm'
  if (!onChange) {
    return (
      <span className={`${cls} tracking-tight text-amber-500`} aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} aria-hidden="true" className={n <= Math.round(value) ? '' : 'text-gray-300'}>
            ★
          </span>
        ))}
      </span>
    )
  }
  return (
    <span role="radiogroup" aria-label="Rating" className={`${cls} inline-flex`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className={`px-0.5 ${n <= value ? 'text-amber-500' : 'text-gray-300 hover:text-amber-300'}`}
        >
          ★
        </button>
      ))}
    </span>
  )
}
