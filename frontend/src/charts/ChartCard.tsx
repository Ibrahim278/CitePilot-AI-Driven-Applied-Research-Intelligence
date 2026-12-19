import { useRef, useState, type ReactNode } from 'react'
import { downloadChartPng, type LegendItem } from './exportPng'

interface Props {
  title: string
  /** Where the numbers come from, shown under the chart and in the PNG (CLAUDE.md rule 2). */
  note: string
  legend?: LegendItem[]
  /** File name for the PNG, without extension. Leave out for cards that are not charts. */
  exportName?: string
  children: ReactNode
}

/** A titled analytics card with a legend, a source note and a PNG download button (F22). */
export function ChartCard({ title, note, legend = [], exportName, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)

  const download = async () => {
    if (!ref.current || !exportName) return
    setBusy(true)
    try {
      await downloadChartPng(ref.current, `${exportName}.png`, title, legend, note)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4" aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {exportName && (
          <button
            type="button"
            onClick={() => void download()}
            disabled={busy}
            className="rounded-md border border-gray-300 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Download PNG'}
          </button>
        )}
      </div>
      {legend.length > 1 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600" aria-label="Legend">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <div ref={ref} className="mt-3">
        {children}
      </div>
      <p className="mt-2 text-xs text-gray-500">{note}</p>
    </section>
  )
}
