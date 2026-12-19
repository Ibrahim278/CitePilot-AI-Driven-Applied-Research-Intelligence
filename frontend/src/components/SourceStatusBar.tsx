import { SOURCE_LABELS, type SourceStatus } from '../types'

export function SourceStatusBar({ sources, tookMs }: { sources: SourceStatus[]; tookMs: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
      {sources.map((s) => (
        <span
          key={s.source}
          className="inline-flex items-center gap-1.5"
          title={s.ok ? `${s.count} paper${s.count === 1 ? '' : 's'}` : (s.error ?? 'Failed')}
        >
          <span className={`h-2 w-2 rounded-full ${s.ok ? 'bg-green-500' : 'bg-amber-500'}`} aria-hidden="true" />
          {SOURCE_LABELS[s.source]} {s.ok ? `(${s.count})` : '(unavailable)'}
        </span>
      ))}
      <span>· {(tookMs / 1000).toFixed(1)} s</span>
    </div>
  )
}
