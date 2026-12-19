import { useMemo } from 'react'
import { Link } from 'react-router'
import { useInsights, useSearch } from '../api/hooks'
import { useCurrentSearch } from '../api/searchParams'
import { insightPapers } from '../charts/topicStats'
import { AiLabel } from '../components/AiLabel'
import { CitationList, CitedText } from '../components/CitedText'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { NoSearchYet, SearchPicker } from '../components/SearchPicker'
import { SlowHint } from '../components/SlowHint'
import { DISCIPLINE_LABELS, type Citation, type InsightItem, type SearchResult } from '../types'

function Section({
  title,
  intro,
  items,
  citations,
  arrows = false,
}: {
  title: string
  intro: string
  items: InsightItem[]
  citations: Citation[]
  arrows?: boolean
}) {
  return (
    <section aria-label={title} className="rounded-xl border border-violet-200 bg-white p-4">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      <p className="text-xs text-gray-500">{intro}</p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">None found in these papers.</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {items.map((item) => (
            <li key={item.title}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">{item.title}</h3>
                {item.from_field && <DisciplineBadge discipline={item.from_field} />}
                {item.from_field && item.to_field && item.to_field !== item.from_field && (
                  <>
                    <span className="text-xs text-gray-400" aria-label={arrows ? 'could help' : 'and'}>
                      {arrows ? 'could help' : 'and'}
                    </span>
                    <DisciplineBadge discipline={item.to_field} />
                  </>
                )}
              </div>
              <div className="mt-1 text-sm leading-relaxed text-gray-700">
                <CitedText text={item.text} citations={citations} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Papers the sources already tag with two or more fields. Not AI: from the field tags. */
function BridgePapers({ results }: { results: SearchResult[] }) {
  const bridges = results.filter((r) => r.paper.disciplines.filter((d) => d !== 'other').length > 1).slice(0, 6)
  return (
    <section aria-label="Papers that already span fields" className="rounded-xl border border-gray-200 bg-white p-4">
      <h2 className="text-base font-semibold text-gray-900">Papers that already span fields</h2>
      <p className="text-xs text-gray-500">From the field tags on each paper, not from AI.</p>
      {bridges.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No paper in these results is tagged with more than one field.</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {bridges.map((r) => (
            <li key={r.paper.id} className="flex flex-wrap items-center gap-2">
              <Link to={`/papers/${encodeURIComponent(r.paper.id)}`} className="text-brand-700 hover:underline">
                {r.paper.title}
              </Link>
              {r.paper.year && <span className="text-gray-500">({r.paper.year})</span>}
              {r.paper.disciplines.map((d) => (
                <DisciplineBadge key={d} discipline={d} />
              ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function InsightsPage() {
  const { search, fromHistory } = useCurrentSearch()
  const results = useSearch(search ?? { q: '' })
  const ids = useMemo(() => (results.data ? insightPapers(results.data.results) : []), [results.data])
  const insights = useInsights(search?.q ?? '', ids, !!results.data)

  if (!search) {
    return (
      <NoSearchYet
        title="Insights"
        intro="Cross-field connections, methods one field could borrow from another, and research gaps."
      />
    )
  }

  const used = results.data?.results.filter((r) => ids.includes(r.paper.id)) ?? []
  const fieldsUsed = [...new Set(used.map((r) => r.paper.disciplines[0] ?? 'other'))]
  const data = insights.data

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Insights</h1>
      <div className="mt-4">
        <SearchPicker page="/insights" search={search} fromHistory={fromHistory} />
      </div>

      {results.isPending && (
        <div className="mt-10">
          <p className="text-center text-gray-500">Searching four sources…</p>
          <SlowHint />
        </div>
      )}
      {results.isError && (
        <p className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          The search failed: {results.error.message}. Is the backend running?
        </p>
      )}
      {results.data && ids.length < 2 && (
        <p className="mt-10 text-center text-gray-500">
          Insights need at least two papers with abstracts. Try a broader search.
        </p>
      )}

      {results.data && ids.length >= 2 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
              <p className="text-sm text-gray-700">
                Read from {ids.length} top papers across {fieldsUsed.map((f) => DISCIPLINE_LABELS[f]).join(', ')}.
              </p>
              <AiLabel model={data?.model} generatedAt={data?.generated_at} />
            </div>
            {insights.isPending && (
              <p className="text-sm text-gray-500">Comparing the papers across fields. This takes about 20 seconds…</p>
            )}
            {insights.isError && <p className="text-sm text-gray-600">{insights.error.message}</p>}
            {data && (
              <>
                <Section
                  title="Cross-field connections"
                  intro="Problems or ideas that papers from different fields share."
                  items={data.connections}
                  citations={data.citations}
                />
                <Section
                  title="Transferable methods"
                  intro="Methods from one field that could help another. These are suggestions, not tested results."
                  items={data.methods}
                  citations={data.citations}
                  arrows
                />
                <Section
                  title="Research gaps"
                  intro="What these papers together leave open. Based only on these papers, so check the wider literature."
                  items={data.gaps}
                  citations={data.citations}
                />
                <section aria-label="Cited papers" className="rounded-xl border border-gray-200 bg-white p-4">
                  <h2 className="mb-2 text-sm font-semibold text-gray-900">Cited papers</h2>
                  <CitationList citations={data.citations} />
                  <p className="mt-3 text-xs text-gray-500">
                    Written only from the abstracts of these papers. Every insight cites at least one of them; check the
                    papers before relying on it.
                  </p>
                </section>
              </>
            )}
          </div>
          <aside className="space-y-4">
            <BridgePapers results={results.data.results} />
          </aside>
        </div>
      )}
    </section>
  )
}
