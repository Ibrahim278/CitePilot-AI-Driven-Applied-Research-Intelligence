import { useEffect, useState } from 'react'

/** After `afterMs`, explain that the free hosted server may be waking up. */
export function SlowHint({ afterMs = 12000 }: { afterMs?: number }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), afterMs)
    return () => clearTimeout(timer)
  }, [afterMs])
  if (!show) return null
  return (
    <p className="mt-2 text-center text-sm text-gray-400">
      Still working. If the server was asleep, the first search can take up to a minute.
    </p>
  )
}
