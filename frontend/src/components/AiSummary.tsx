import { useSummary } from '../api/hooks'
import { AiLabel } from './AiLabel'

const PARTS = [
  ['objective', 'Objective'],
  ['method', 'Method'],
  ['results', 'Results'],
  ['limitations', 'Limitations'],
] as const

/** Structured AI summary of one paper (F5), written from the abstract only. */
export function AiSummary({ paperId, hasAbstract }: { paperId: string; hasAbstract: boolean }) {
  const { data, isPending, isError, error } = useSummary(paperId, hasAbstract)
  return (
    <section aria-label="AI summary" className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900">Summary</h2>
        <AiLabel model={data?.model} generatedAt={data?.generated_at} />
      </div>
      {!hasAbstract ? (
        <p className="mt-2 text-sm text-gray-600">No abstract is available, so there is nothing to summarise.</p>
      ) : isPending ? (
        <p className="mt-2 text-sm text-gray-500">Summarising the abstract…</p>
      ) : isError ? (
        <p className="mt-2 text-sm text-gray-600">No AI summary: {error.message}</p>
      ) : (
        <>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {PARTS.map(([key, label]) => (
              <div key={key}>
                <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{label}</dt>
                <dd className="mt-1 text-sm text-gray-800">{data[key]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-gray-500">Written from the abstract only.</p>
        </>
      )}
    </section>
  )
}
