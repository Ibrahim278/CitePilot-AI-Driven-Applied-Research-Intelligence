import { Link } from 'react-router'
import { SOURCE_LABELS, type SearchResult } from '../types'
import { CitationCount } from './CitationCount'
import { DisciplineBadge } from './DisciplineBadge'
import { SaveButton } from './SaveButton'

function authorLine(names: string[]): string {
  if (names.length === 0) return 'Unknown authors'
  if (names.length <= 3) return names.join(', ')
  return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`
}

export function PaperCard({ result }: { result: SearchResult }) {
  const { paper, metrics } = result
  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-brand-600/40">
      <div className="flex flex-wrap gap-1.5">
        {paper.disciplines.map((d) => (
          <DisciplineBadge key={d} discipline={d} />
        ))}
        {paper.open_access && (
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Open access
          </span>
        )}
      </div>
      <h3 className="mt-2 text-base leading-snug font-semibold text-gray-900">
        <Link to={`/papers/${encodeURIComponent(paper.id)}`} className="hover:text-brand-700 hover:underline">
          {paper.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-gray-600">
        {authorLine(paper.authors.map((a) => a.name))}
        {paper.year && <> · {paper.year}</>}
        {paper.venue && <> · <span className="italic">{paper.venue}</span></>}
      </p>
      {paper.abstract && <p className="mt-2 line-clamp-3 text-sm text-gray-700">{paper.abstract}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
        <CitationCount metrics={metrics} />
        <span>Found in {paper.sources.map((s) => SOURCE_LABELS[s]).join(', ')}</span>
        <span className="ml-auto">
          <SaveButton result={result} compact />
        </span>
      </div>
    </article>
  )
}
