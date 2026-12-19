import { formatFetched, primaryMetrics, SOURCE_LABELS, type PaperMetrics } from '../types'

/** One citation count, always with the source it came from (CLAUDE.md rule 2). */
export function CitationCount({ metrics }: { metrics: PaperMetrics[] }) {
  const m = primaryMetrics(metrics)
  if (!m) return <span className="text-gray-400">Citations: not reported</span>
  return (
    <span title={`From ${SOURCE_LABELS[m.source]}, fetched ${formatFetched(m.fetched_at)}`}>
      <strong className="font-semibold text-gray-800">{m.citation_count?.toLocaleString()}</strong>{' '}
      citations <span className="text-gray-400">({SOURCE_LABELS[m.source]})</span>
    </span>
  )
}
