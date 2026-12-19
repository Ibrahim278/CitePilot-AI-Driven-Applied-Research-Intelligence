import { useHealth } from '../api/hooks'

export function ApiStatus() {
  const { data, isPending, isError } = useHealth()
  const [dot, label] = isPending
    ? ['bg-gray-400', 'Connecting to API']
    : isError
      ? ['bg-red-500', 'API offline']
      : ['bg-green-500', `API ${data.version}`]
  return (
    <span className="inline-flex items-center gap-2 text-xs text-gray-500">
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  )
}
