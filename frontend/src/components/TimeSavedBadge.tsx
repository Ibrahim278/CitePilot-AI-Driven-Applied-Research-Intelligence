import { estimateTimeSaved, formatMinutes, MINUTES_PER_QUERY, SCREENING_SOURCE, SECONDS_PER_ABSTRACT } from '../api/timeSaved'
import type { SearchResponse } from '../types'

/** Rough estimate of manual search and screening time this search replaced (F25). */
export function TimeSavedBadge({ response }: { response: SearchResponse }) {
  const t = estimateTimeSaved(response)
  if (t.databases === 0 || t.records === 0) return null
  return (
    <details className="text-xs text-gray-600">
      <summary className="cursor-pointer">
        About <strong className="text-gray-900">{formatMinutes(t.manualMinutes)}</strong> of manual searching and
        screening, done in {Math.max(1, Math.round(t.quillvergeSeconds))} s (rough estimate)
      </summary>
      <div className="mt-2 rounded-lg border border-gray-200 bg-white p-3">
        <p>
          <strong>Searching:</strong> {t.queries} {t.queries === 1 ? 'query' : 'queries'} × {t.databases}{' '}
          {t.databases === 1 ? 'database' : 'databases'} × {MINUTES_PER_QUERY} min each ={' '}
          {formatMinutes(t.searchMinutes)}. The {MINUTES_PER_QUERY} minutes to write, run and export one query is our
          own assumption.
        </p>
        <p className="mt-1">
          <strong>Screening:</strong> {t.records} titles and abstracts × {SECONDS_PER_ABSTRACT} s ={' '}
          {formatMinutes(t.screenMinutes)}. {SECONDS_PER_ABSTRACT} s is the mean screening time per abstract measured
          by{' '}
          <a href={SCREENING_SOURCE.url} target="_blank" rel="noreferrer" className="text-brand-700 underline">
            {SCREENING_SOURCE.label}
          </a>
          .
        </p>
        <p className="mt-1 text-gray-500">
          It leaves out reading full papers and writing up, and you should still check the papers yourself.
        </p>
      </div>
    </details>
  )
}
