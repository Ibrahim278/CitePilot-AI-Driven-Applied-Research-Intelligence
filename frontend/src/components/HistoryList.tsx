import { useState } from 'react'
import { Link } from 'react-router'
import {
  clearHistory,
  describeFilters,
  removeSearch,
  resultsPath,
  useHistory,
  type HistoryEntry,
} from '../api/history'
import { formatFetched } from '../types'

function Row({ entry }: { entry: HistoryEntry }) {
  const n = entry.response.total
  return (
    <li className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 bg-white p-3 text-left">
      <div className="min-w-0">
        <Link to={resultsPath(entry.params)} className="font-medium text-brand-800 hover:underline">
          {entry.params.q}
        </Link>
        <p className="mt-0.5 text-xs text-gray-500">
          {describeFilters(entry.params)} · {n} {n === 1 ? 'paper' : 'papers'} · {formatFetched(entry.savedAt)}
        </p>
      </div>
      <button
        type="button"
        onClick={() => removeSearch(entry.key)}
        aria-label={`Remove "${entry.params.q}" from history`}
        className="shrink-0 rounded px-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
      >
        ×
      </button>
    </li>
  )
}

interface Props {
  /** Show only the newest few, with a link to the full history. */
  limit?: number
}

/** Past searches saved in this browser. Opening one shows the saved results instantly. */
export function HistoryList({ limit }: Props) {
  const entries = useHistory()
  const [confirming, setConfirming] = useState(false)
  if (entries.length === 0) {
    return limit ? null : (
      <p className="text-gray-500">
        No searches yet. <Link to="/search" className="text-brand-700 underline">Ask a research question</Link> and it
        will appear here.
      </p>
    )
  }
  const shown = limit ? entries.slice(0, limit) : entries
  return (
    <div>
      <ul className="space-y-2" aria-label="Search history">
        {shown.map((e) => (
          <Row key={e.key} entry={e} />
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between text-sm">
        {limit ? (
          entries.length > limit ? (
            <Link to="/history" className="text-brand-700 hover:underline">
              See all {entries.length} past searches
            </Link>
          ) : (
            <span />
          )
        ) : confirming ? (
          <span className="flex items-center gap-3">
            <span className="text-gray-700">Clear all {entries.length} searches?</span>
            <button
              type="button"
              onClick={() => {
                clearHistory()
                setConfirming(false)
              }}
              className="font-medium text-red-700 hover:underline"
            >
              Yes, clear
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="text-gray-600 hover:underline">
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="text-gray-600 hover:underline">
            Clear history
          </button>
        )}
      </div>
    </div>
  )
}
