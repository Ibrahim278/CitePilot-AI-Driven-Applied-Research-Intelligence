import { useMemo } from 'react'
import { useNetwork, useSearch } from '../api/hooks'
import { useCurrentSearch } from '../api/searchParams'
import { ChartCard } from '../charts/ChartCard'
import { FIELD_COLORS } from '../charts/colors'
import { NetworkGraph } from '../charts/NetworkGraph'
import { FIELDS } from '../charts/topicStats'
import { NoSearchYet, SearchPicker } from '../components/SearchPicker'
import { SlowHint } from '../components/SlowHint'
import { DISCIPLINE_LABELS, formatFetched } from '../types'

export default function NetworkPage() {
  const { search, fromHistory } = useCurrentSearch()
  const results = useSearch(search ?? { q: '' })
  const ids = useMemo(() => results.data?.results.map((r) => r.paper.id) ?? [], [results.data])
  const network = useNetwork(ids)

  if (!search) {
    return (
      <NoSearchYet
        title="Citation network"
        intro="See which papers in a search cite each other or build on the same references."
      />
    )
  }

  const data = network.data
  const cites = data?.links.filter((l) => l.kind === 'cites').length ?? 0
  const shared = data?.links.filter((l) => l.kind === 'shared_refs').length ?? 0
  const fields = FIELDS.filter((f) => results.data?.results.some((r) => (r.paper.disciplines[0] ?? 'other') === f))

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Citation network</h1>
      <div className="mt-4">
        <SearchPicker page="/network" search={search} fromHistory={fromHistory} />
      </div>

      {(results.isPending || (results.data && network.isPending)) && (
        <div className="mt-10">
          <p className="text-center text-gray-500">
            {results.isPending ? 'Searching four sources…' : 'Reading reference lists from OpenAlex…'}
          </p>
          {results.isPending && <SlowHint />}
        </div>
      )}
      {results.isError && (
        <p className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          The search failed: {results.error.message}. Is the backend running?
        </p>
      )}
      {network.isError && (
        <p className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          Could not load citation links: {network.error.message}
        </p>
      )}

      {results.data && data && (
        <div className="mt-6">
          <ChartCard
            title={`${cites} citation ${cites === 1 ? 'link' : 'links'} and ${shared} shared-reference ${shared === 1 ? 'link' : 'links'} among ${ids.length} papers`}
            exportName="citation-network"
            legend={fields.map((f) => ({ label: DISCIPLINE_LABELS[f], color: FIELD_COLORS[f] }))}
            note={`Links from OpenAlex reference lists, fetched ${formatFetched(data.fetched_at)}. OpenAlex knew ${data.resolved.length} of the ${ids.length} papers; the others can't have links. Circle size shows citations, colour shows the first field.`}
          >
            <NetworkGraph results={results.data.results} links={data.links} />
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <svg width="28" height="8" aria-hidden="true">
                  <line x1="0" y1="4" x2="22" y2="4" stroke="#6b7280" strokeWidth="1.5" />
                  <path d="M 22 1 L 28 4 L 22 7 z" fill="#6b7280" />
                </svg>
                cites (arrow points to the cited paper)
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="28" height="8" aria-hidden="true">
                  <line x1="0" y1="4" x2="28" y2="4" stroke="#9ca3af" strokeWidth="2" strokeDasharray="4 3" />
                </svg>
                share 2 or more references (thicker = more)
              </span>
              <span>Faded circles have no links. Hover to highlight, click to open a paper.</span>
            </div>
          </ChartCard>
        </div>
      )}
    </section>
  )
}
