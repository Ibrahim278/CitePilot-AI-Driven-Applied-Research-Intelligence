import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useSearch } from '../api/hooks'
import { pagePath, readSearchParams, SORTS } from '../api/searchParams'
import { AiAnswerPanel } from '../components/AiAnswerPanel'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { DisciplinePicker } from '../components/DisciplinePicker'
import { ExpansionTerms } from '../components/ExpansionTerms'
import { PaperCard } from '../components/PaperCard'
import { SearchForm } from '../components/SearchForm'
import { SlowHint } from '../components/SlowHint'
import { SourceStatusBar } from '../components/SourceStatusBar'
import { TimeSavedBadge } from '../components/TimeSavedBadge'
import { DISCIPLINE_LABELS, DISCIPLINES, formatFetched, type Discipline, type SearchResult } from '../types'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function groupByField(results: SearchResult[]): [Discipline, SearchResult[]][] {
  const order: Discipline[] = [...DISCIPLINES, 'other']
  return order
    .map((d): [Discipline, SearchResult[]] => [d, results.filter((r) => r.paper.disciplines.includes(d))])
    .filter(([, rs]) => rs.length > 0)
}

/** Papers the AI answer reads: the top results by relevance that have an abstract. */
const ANSWER_PAPERS = 8
function topIds(results: SearchResult[]): string[] {
  return [...results]
    .sort((a, b) => b.score - a.score) // same papers whatever the chosen sort
    .filter((r) => r.paper.abstract)
    .slice(0, ANSWER_PAPERS)
    .map((r) => r.paper.id)
}

export default function ResultsPage() {
  const [params, setParams] = useSearchParams()
  const search = useMemo(() => readSearchParams(params), [params])
  const view = params.get('view') === 'list' ? 'list' : 'fields'
  const { data, isPending, isError, error, isFetching, dataUpdatedAt, refetch } = useSearch(search)

  const update = (changes: Record<string, string | string[] | undefined>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      next.delete(key)
      for (const v of Array.isArray(value) ? value : value ? [value] : []) next.append(key, v)
    }
    setParams(next, { replace: true })
  }

  if (!search.q) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-brand-900">Results</h1>
        <p className="mt-2 text-gray-600">Search for a question first.</p>
        <div className="mt-6">
          <SearchForm />
        </div>
      </section>
    )
  }

  const counts: Partial<Record<Discipline, number>> = {}
  for (const r of data?.results ?? []) for (const d of r.paper.disciplines) counts[d] = (counts[d] ?? 0) + 1

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <p className="text-sm text-gray-500">Results for</p>
      <h1 className="text-2xl font-semibold text-brand-900">{search.q}</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-5 text-sm" aria-label="Filters">
          <div>
            <h2 className="mb-2 font-medium text-gray-800">Fields</h2>
            <DisciplinePicker
              value={search.disciplines ?? []}
              onChange={(next) => update({ disciplines: next })}
            />
          </div>
          <div>
            <label htmlFor="sort" className="mb-1 block font-medium text-gray-800">
              Sort by
            </label>
            <select
              id="sort"
              value={search.sort}
              onChange={(e) => update({ sort: e.target.value === 'relevance' ? undefined : e.target.value })}
              className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="mb-1 font-medium text-gray-800">Year</legend>
            <div className="flex items-center gap-2">
              <input
                aria-label="From year"
                inputMode="numeric"
                placeholder="From"
                defaultValue={search.year_from ?? ''}
                onBlur={(e) => update({ year_from: e.target.value.trim() || undefined })}
                className="w-full rounded-md border border-gray-300 px-2 py-1.5"
              />
              <span className="text-gray-400">to</span>
              <input
                aria-label="To year"
                inputMode="numeric"
                placeholder="To"
                defaultValue={search.year_to ?? ''}
                onBlur={(e) => update({ year_to: e.target.value.trim() || undefined })}
                className="w-full rounded-md border border-gray-300 px-2 py-1.5"
              />
            </div>
          </fieldset>
          <div>
            <label htmlFor="min-cites" className="mb-1 block font-medium text-gray-800">
              Minimum citations
            </label>
            <input
              id="min-cites"
              inputMode="numeric"
              placeholder="0"
              defaultValue={search.min_citations ?? ''}
              onBlur={(e) => update({ min_citations: e.target.value.trim() || undefined })}
              className="w-full rounded-md border border-gray-300 px-2 py-1.5"
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!search.open_access}
              onChange={(e) => update({ open_access: e.target.checked ? 'true' : undefined })}
            />
            Open access only
          </label>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {data ? (
              <div className="space-y-1">
                <SourceStatusBar sources={data.sources} tookMs={data.took_ms} />
                <TimeSavedBadge response={data} />
                <p className="text-xs text-gray-500">
                  {isFetching ? (
                    'Searching again…'
                  ) : (
                    <>
                      Saved to your <Link to="/history" className="underline">history</Link> on{' '}
                      {formatFetched(new Date(dataUpdatedAt).toISOString())}.{' '}
                      <button type="button" onClick={() => void refetch()} className="text-brand-700 hover:underline">
                        Search again for fresh results
                      </button>
                    </>
                  )}
                </p>
              </div>
            ) : (
              <span className="text-xs text-gray-500">Searching OpenAlex, Semantic Scholar, arXiv and PubMed…</span>
            )}
            <div className="inline-flex rounded-md border border-gray-300 bg-white text-sm" role="group" aria-label="View">
              <button
                type="button"
                aria-pressed={view === 'fields'}
                onClick={() => update({ view: undefined })}
                className={`rounded-l-md px-3 py-1 ${view === 'fields' ? 'bg-brand-50 font-medium text-brand-700' : 'text-gray-600'}`}
              >
                By field
              </button>
              <button
                type="button"
                aria-pressed={view === 'list'}
                onClick={() => update({ view: 'list' })}
                className={`rounded-r-md px-3 py-1 ${view === 'list' ? 'bg-brand-50 font-medium text-brand-700' : 'text-gray-600'}`}
              >
                Ranked list
              </button>
            </div>
          </div>

          {isPending && (
            <div className="mt-10">
              <p className="text-center text-gray-500">Searching four sources…</p>
              <SlowHint />
            </div>
          )}
          {isError && (
            <p className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
              The search failed: {error.message}. Is the backend running?
            </p>
          )}
          {data && data.results.length === 0 && (
            <p className="mt-10 text-center text-gray-500">No papers match. Try fewer filters or other words.</p>
          )}

          {data && data.results.length > 0 && (
            <div className="mt-4 space-y-3">
              <AiAnswerPanel question={search.q} paperIds={topIds(data.results)} />
              {data.expansion && <ExpansionTerms expansion={data.expansion} />}
              <nav aria-label="More on this search" className="flex flex-wrap gap-2 text-sm">
                <Link
                  to={pagePath('/insights', search)}
                  className="rounded-md border border-violet-200 bg-white px-3 py-1.5 text-violet-800 hover:bg-violet-50"
                >
                  Cross-field insights for this search
                </Link>
                <Link
                  to={pagePath('/analytics', search)}
                  className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50"
                >
                  Analytics for this search
                </Link>
                <Link
                  to={pagePath('/network', search)}
                  className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50"
                >
                  Citation network
                </Link>
                <Link
                  to={pagePath('/assistant', search)}
                  className="rounded-md border border-violet-200 bg-white px-3 py-1.5 text-violet-800 hover:bg-violet-50"
                >
                  Ask follow-up questions
                </Link>
              </nav>
            </div>
          )}

          {data && data.results.length > 0 && (
            <div className={`mt-6 ${isFetching ? 'opacity-60' : ''}`}>
              <p className="mb-3 text-sm text-gray-600">
                {plural(data.total, 'paper')}
                {DISCIPLINES.filter((d) => counts[d]).length > 0 && ' across '}
                {DISCIPLINES.filter((d) => counts[d])
                  .map((d) => `${DISCIPLINE_LABELS[d]} (${counts[d]})`)
                  .join(', ')}
                {data.total > data.results.length && `. Showing the top ${data.results.length}.`}
              </p>
              {view === 'list' ? (
                <div className="space-y-3">
                  {data.results.map((r) => (
                    <PaperCard key={r.paper.id} result={r} />
                  ))}
                </div>
              ) : (
                <div className="space-y-8">
                  {groupByField(data.results).map(([d, rs]) => (
                    <section key={d} aria-labelledby={`field-${d}`}>
                      <h2 id={`field-${d}`} className="mb-3 flex items-center gap-2 text-lg font-semibold text-gray-900">
                        <DisciplineBadge discipline={d} />
                        <span className="text-sm font-normal text-gray-500">{plural(rs.length, 'paper')}</span>
                      </h2>
                      <div className="space-y-3">
                        {rs.slice(0, 8).map((r) => (
                          <PaperCard key={r.paper.id} result={r} />
                        ))}
                      </div>
                      {rs.length > 8 && (
                        <button
                          type="button"
                          onClick={() => update({ disciplines: [d], view: 'list' })}
                          className="mt-2 text-sm text-brand-700 hover:underline"
                        >
                          Show all {rs.length} {DISCIPLINE_LABELS[d]} {rs.length === 1 ? 'paper' : 'papers'}
                        </button>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
          <p className="mt-8 text-xs text-gray-400">
            Citation counts come from one named source per paper (OpenAlex first, then Semantic Scholar) and are
            never mixed. <Link to="/about" className="underline">How metrics work</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
