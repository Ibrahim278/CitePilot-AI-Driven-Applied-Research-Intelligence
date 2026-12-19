import { useMemo } from 'react'
import { Link } from 'react-router'
import { useSearch } from '../api/hooks'
import { useCurrentSearch } from '../api/searchParams'
import { ChartCard } from '../charts/ChartCard'
import { CitationsByYearChart } from '../charts/CitationsByYearChart'
import { FIELD_COLORS } from '../charts/colors'
import { PublicationsByYearChart } from '../charts/PublicationsByYearChart'
import { FIELDS, topicStats, type Ranked } from '../charts/topicStats'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { NoSearchYet, SearchPicker } from '../components/SearchPicker'
import { SlowHint } from '../components/SlowHint'
import { DISCIPLINE_LABELS, formatFetched, SOURCE_LABELS, type Source } from '../types'

const pct = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : 'n/a')

function Tile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

/** A short ranked list with a bar for each row's share of the top row. */
function RankedList({ rows, unit }: { rows: Ranked[]; unit: string }) {
  if (rows.length === 0) return <p className="text-sm text-gray-500">Not enough data in these results.</p>
  const max = rows[0].papers
  return (
    <ol className="space-y-2 text-sm">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex justify-between gap-3">
            <span className="truncate text-gray-800" title={r.name}>
              {r.name}
            </span>
            <span className="shrink-0 text-gray-500">
              {r.papers} {unit}
              {r.papers === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-gray-100">
            <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${(100 * r.papers) / max}%` }} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function sourceNote(sources: Partial<Record<Source, number>>): string {
  const parts = Object.entries(sources).map(([s, n]) => `${SOURCE_LABELS[s as Source]} for ${n}`)
  return parts.length ? `Each count comes from one source per paper, never mixed: ${parts.join(', ')}.` : ''
}

export default function AnalyticsPage() {
  const { search, fromHistory } = useCurrentSearch()
  const { data, isPending, isError, error, dataUpdatedAt } = useSearch(search ?? { q: '' })
  const stats = useMemo(() => (data ? topicStats(data.results) : null), [data])

  if (!search) {
    return (
      <NoSearchYet
        title="Analytics"
        intro="Publications per year by field, top-cited papers, citation growth, top authors and venues, and open-access share for a search."
      />
    )
  }

  const fields = stats ? FIELDS.filter((f) => stats.publicationsByYear.some((r) => r.counts[f] > 0)) : []
  const fetched = dataUpdatedAt ? formatFetched(new Date(dataUpdatedAt).toISOString()) : ''

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Analytics</h1>
      <div className="mt-4">
        <SearchPicker page="/analytics" search={search} fromHistory={fromHistory} />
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
      {stats && stats.papers === 0 && <p className="mt-10 text-center text-gray-500">This search found no papers.</p>}

      {stats && stats.papers > 0 && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Papers" value={stats.papers} hint={`Top results of this search, fetched ${fetched}`} />
            <Tile
              label="Years covered"
              value={stats.yearRange ? `${stats.yearRange[0]} to ${stats.yearRange[1]}` : 'n/a'}
            />
            <Tile
              label="Open access"
              value={pct(stats.openAccess.open, stats.openAccess.open + stats.openAccess.closed)}
              hint={`${stats.openAccess.open} open, ${stats.openAccess.closed} closed, ${stats.openAccess.unknown} unknown`}
            />
            <Tile label="Cross-field papers" value={stats.crossField} hint="Tagged with two or more of the four fields" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Papers per year by field"
              exportName="papers-per-year-by-field"
              legend={fields.map((f) => ({ label: DISCIPLINE_LABELS[f], color: FIELD_COLORS[f] }))}
              note="Publication years from the paper sources. A paper tagged with two fields counts once in each."
            >
              <PublicationsByYearChart data={stats.publicationsByYear} fields={fields} />
            </ChartCard>

            <ChartCard
              title="Citation growth"
              exportName="citation-growth"
              note={
                stats.citationsByYearPapers
                  ? `Citations received each year by ${stats.citationsByYearPapers} of these papers, from OpenAlex (fetched ${formatFetched(stats.citationsFetchedAt ?? '')}). OpenAlex reports about the last 10 years; the current year is partial.`
                  : 'No paper in these results has yearly citation counts from OpenAlex.'
              }
            >
              {stats.citationsByYear.length > 0 ? (
                <CitationsByYearChart data={stats.citationsByYear} />
              ) : (
                <p className="text-sm text-gray-500">No yearly citation data.</p>
              )}
            </ChartCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title="Field mix" note="How many papers each field tag covers.">
              <ul className="space-y-2 text-sm">
                {FIELDS.filter((f) => stats.fieldCounts[f] > 0).map((f) => (
                  <li key={f}>
                    <div className="flex items-center justify-between">
                      <DisciplineBadge discipline={f} />
                      <span className="text-gray-500">
                        {stats.fieldCounts[f]} ({pct(stats.fieldCounts[f], stats.papers)})
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                      <div
                        className="h-1.5 rounded-full"
                        style={{
                          width: `${(100 * stats.fieldCounts[f]) / stats.papers}%`,
                          background: FIELD_COLORS[f],
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </ChartCard>
            <ChartCard title="Top authors" note="Authors with the most papers in these results.">
              <RankedList rows={stats.topAuthors} unit="paper" />
            </ChartCard>
            <ChartCard title="Top venues" note="Journals and conferences with the most papers in these results.">
              <RankedList rows={stats.topVenues} unit="paper" />
            </ChartCard>
          </div>

          <ChartCard title="Most-cited papers" note={sourceNote(stats.citationSources)}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-gray-500">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Paper</th>
                    <th className="py-1 pr-3 font-medium">Fields</th>
                    <th className="py-1 pr-3 font-medium">Year</th>
                    <th className="py-1 pr-3 text-right font-medium">Citations</th>
                    <th className="py-1 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats.topCited.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 pr-3">
                        <Link to={`/papers/${encodeURIComponent(p.id)}`} className="text-brand-700 hover:underline">
                          {p.title}
                        </Link>
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {p.disciplines.map((d) => (
                            <DisciplineBadge key={d} discipline={d} />
                          ))}
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-gray-600">{p.year ?? 'n/a'}</td>
                      <td className="py-2 pr-3 text-right font-semibold text-gray-900">
                        {p.metrics.citation_count?.toLocaleString()}
                      </td>
                      <td className="py-2 text-xs text-gray-500" title={`Fetched ${formatFetched(p.metrics.fetched_at)}`}>
                        {SOURCE_LABELS[p.metrics.source]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </div>
      )}
    </section>
  )
}
