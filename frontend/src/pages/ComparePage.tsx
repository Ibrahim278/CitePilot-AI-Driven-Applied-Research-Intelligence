import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useComparison, usePapers } from '../api/hooks'
import { useLibrary } from '../api/library'
import { ChartCard } from '../charts/ChartCard'
import { CitationTrendsChart } from '../charts/CitationTrendsChart'
import { SERIES_COLORS } from '../charts/colors'
import { AiLabel } from '../components/AiLabel'
import { CitationList, CitedText } from '../components/CitedText'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { formatFetched, primaryMetrics, SOURCE_LABELS, type SearchResult } from '../types'

const MAX_COMPARE = 4

const short = (title: string) => (title.length > 48 ? `${title.slice(0, 46)}…` : title)

type Row = [string, (r: SearchResult) => React.ReactNode]

const ROWS: Row[] = [
  ['Year', (r) => r.paper.year ?? 'n/a'],
  ['Venue', (r) => r.paper.venue ?? 'n/a'],
  [
    'Fields',
    (r) => (
      <div className="flex flex-wrap gap-1">
        {r.paper.disciplines.map((d) => (
          <DisciplineBadge key={d} discipline={d} />
        ))}
      </div>
    ),
  ],
  ['Authors', (r) => r.paper.authors.length || 'n/a'],
  ['Open access', (r) => (r.paper.open_access === null ? 'Unknown' : r.paper.open_access ? 'Yes' : 'No')],
  [
    'Citations',
    (r) => {
      const m = primaryMetrics(r.metrics)
      return m ? (
        <span title={`Fetched ${formatFetched(m.fetched_at)}`}>
          <strong>{m.citation_count?.toLocaleString()}</strong>{' '}
          <span className="text-xs text-gray-500">({SOURCE_LABELS[m.source]})</span>
        </span>
      ) : (
        'Not reported'
      )
    },
  ],
  [
    'Influential citations',
    (r) => {
      const m = r.metrics.find((x) => x.source === 'semantic_scholar' && x.influential_citation_count !== null)
      return m ? (
        <span>
          {m.influential_citation_count?.toLocaleString()} <span className="text-xs text-gray-500">(Semantic Scholar)</span>
        </span>
      ) : (
        'n/a'
      )
    },
  ],
  [
    'References',
    (r) => {
      const m = primaryMetrics(r.metrics)
      return m?.reference_count != null ? (
        <span>
          {m.reference_count.toLocaleString()} <span className="text-xs text-gray-500">({SOURCE_LABELS[m.source]})</span>
        </span>
      ) : (
        'n/a'
      )
    },
  ],
]

export default function ComparePage() {
  const [params, setParams] = useSearchParams()
  const ids = useMemo(() => [...new Set(params.getAll('ids'))].slice(0, MAX_COMPARE), [params])
  const library = useLibrary()
  const saved = useMemo(() => {
    const map = new Map<string, SearchResult>()
    for (const c of library) for (const p of c.papers) map.set(p.result.paper.id, p.result)
    return map
  }, [library])
  const queries = usePapers(ids, saved)
  const loaded = queries.map((q) => q.data).filter((r): r is SearchResult => !!r)
  const withAbstract = ids.filter((id) => loaded.find((r) => r.paper.id === id)?.paper.abstract)
  const ready = loaded.length === ids.length
  const ai = useComparison(ready ? withAbstract : [])

  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, MAX_COMPARE)
    setParams(next.map((x): [string, string] => ['ids', x]), { replace: true })
  }

  const trends = loaded
    .map((r, i) => ({ r, i, m: r.metrics.find((m) => m.source === 'openalex' && m.citations_by_year.length) }))
    .filter((x) => x.m)
    .map(({ r, i, m }) => ({ label: `[${i + 1}] ${short(r.paper.title)}`, data: m!.citations_by_year, color: SERIES_COLORS[i] }))

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Compare papers</h1>
      <p className="mt-1 text-sm text-gray-600">Pick two to four papers from your Library to see them side by side.</p>

      <details className="mt-4 rounded-xl border border-gray-200 bg-white p-4" open={ids.length < 2}>
        <summary className="cursor-pointer text-sm font-medium text-gray-800">
          Choose papers ({ids.length} of {MAX_COMPARE})
        </summary>
        {saved.size === 0 ? (
          <p className="mt-2 text-sm text-gray-500">
            Your <Link to="/library" className="text-brand-700 underline">Library</Link> is empty. Save papers with ☆ Save
            first.
          </p>
        ) : (
          <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-sm" aria-label="Papers to compare">
            {[...saved.values()].map((r) => (
              <li key={r.paper.id}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={ids.includes(r.paper.id)}
                    disabled={!ids.includes(r.paper.id) && ids.length >= MAX_COMPARE}
                    onChange={() => toggle(r.paper.id)}
                  />
                  <span>
                    {r.paper.title} {r.paper.year && <span className="text-gray-500">({r.paper.year})</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </details>

      {ids.length >= 2 && (
        <div className="mt-6 space-y-6">
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="w-40 p-3" />
                  {ids.map((id, i) => {
                    const r = loaded.find((x) => x.paper.id === id)
                    return (
                      <th key={id} className="p-3 align-top font-medium">
                        <span className="flex items-start gap-2">
                          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: SERIES_COLORS[i] }} />
                          <span>
                            <span className="text-gray-500">[{i + 1}]</span>{' '}
                            {r ? (
                              <Link to={`/papers/${encodeURIComponent(id)}`} className="text-brand-700 hover:underline">
                                {r.paper.title}
                              </Link>
                            ) : (
                              <span className="text-gray-500">Loading {id}…</span>
                            )}
                          </span>
                        </span>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ROWS.map(([label, cell]) => (
                  <tr key={label}>
                    <th scope="row" className="p-3 font-medium text-gray-600">
                      {label}
                    </th>
                    {ids.map((id) => {
                      const r = loaded.find((x) => x.paper.id === id)
                      return (
                        <td key={id} className="p-3 align-top text-gray-800">
                          {r ? cell(r) : ''}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ChartCard
            title="Citations per year"
            exportName="compare-citations-per-year"
            legend={trends.map((t) => ({ label: t.label, color: t.color }))}
            note={
              trends.length
                ? 'Yearly counts from OpenAlex only (about the last 10 years); the current year is partial.'
                : 'None of these papers has yearly citation counts from OpenAlex.'
            }
          >
            {trends.length > 0 && <CitationTrendsChart trends={trends} />}
          </ChartCard>

          <section aria-label="AI comparison" className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900">How they differ</h2>
              <AiLabel model={ai.data?.model} generatedAt={ai.data?.generated_at} />
            </div>
            {withAbstract.length < 2 && ready ? (
              <p className="mt-2 text-sm text-gray-600">At least two of these papers need an abstract for an AI comparison.</p>
            ) : ai.isPending ? (
              <p className="mt-2 text-sm text-gray-500">Reading the abstracts and comparing…</p>
            ) : ai.isError ? (
              <p className="mt-2 text-sm text-gray-600">{ai.error.message}</p>
            ) : (
              <>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-800">
                  <CitedText text={ai.data.text} citations={ai.data.citations} />
                </div>
                <div className="mt-4 border-t border-violet-200 pt-3">
                  <CitationList citations={ai.data.citations} />
                </div>
                <p className="mt-3 text-xs text-gray-500">Written only from the abstracts. Check the papers before relying on it.</p>
              </>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
