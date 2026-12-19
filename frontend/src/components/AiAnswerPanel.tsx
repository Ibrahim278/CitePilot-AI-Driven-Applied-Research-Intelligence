import { Link } from 'react-router'
import { useAnswer } from '../api/hooks'
import { AiLabel } from './AiLabel'
import { CitedText } from './CitedText'

/** Cited answer at the top of Results (F6). Only links to papers that were retrieved. */
export function AiAnswerPanel({ question, paperIds }: { question: string; paperIds: string[] }) {
  const { data, isPending, isError, error } = useAnswer(question, paperIds)
  return (
    <section aria-label="AI answer" className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">Answer from the top {paperIds.length} papers</h2>
        <AiLabel model={data?.model} generatedAt={data?.generated_at} />
      </div>
      {isPending && <p className="mt-3 text-sm text-gray-500">Reading the top papers and writing a cited answer…</p>}
      {isError && <p className="mt-3 text-sm text-gray-600">{error.message}</p>}
      {data && (
        <>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-800">
            <CitedText text={data.text} citations={data.citations} />
          </div>
          <ol className="mt-4 space-y-1 border-t border-violet-200 pt-3 text-xs text-gray-600">
            {data.citations.map((c) => (
              <li key={c.number}>
                <span className="font-semibold text-violet-800">[{c.number}]</span>{' '}
                <Link to={`/papers/${encodeURIComponent(c.paper_id)}`} className="hover:underline">
                  {c.title}
                </Link>
                {c.year && ` (${c.year})`}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-gray-500">
            Written only from the abstracts of the papers listed. Check the papers before relying on it.
          </p>
        </>
      )}
    </section>
  )
}
