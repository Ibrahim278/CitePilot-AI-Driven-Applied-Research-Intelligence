import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAnswer } from '../api/hooks'
import type { Citation } from '../types'
import { AiLabel } from './AiLabel'

const MARKER = /\[(\d+)\]/g

/** Render answer text, turning [n] into links to the cited paper. Handles **bold** too. */
function renderParagraph(text: string, byNumber: Map<number, Citation>): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(MARKER)) {
    const n = Number(m[1])
    const cite = byNumber.get(n)
    out.push(...renderBold(text.slice(last, m.index), out.length))
    out.push(
      cite ? (
        <Link
          key={`c${m.index}`}
          to={`/papers/${encodeURIComponent(cite.paper_id)}`}
          title={cite.title}
          className="mx-0.5 rounded bg-violet-100 px-1 text-xs font-semibold text-violet-800 no-underline hover:bg-violet-200"
        >
          {n}
        </Link>
      ) : (
        <Fragment key={`c${m.index}`} />
      ),
    )
    last = (m.index ?? 0) + m[0].length
  }
  out.push(...renderBold(text.slice(last), out.length))
  return out
}

function renderBold(text: string, keyBase: number): ReactNode[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? <strong key={`b${keyBase}-${i}`}>{part}</strong> : <Fragment key={`t${keyBase}-${i}`}>{part}</Fragment>,
  )
}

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
      {isError && <p className="mt-3 text-sm text-gray-600">No AI answer: {error.message}</p>}
      {data && (
        <>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-gray-800">
            {data.text
              .split(/\n\s*\n/)
              .filter((p) => p.trim())
              .map((p, i) => (
                <p key={i}>{renderParagraph(p.trim(), new Map(data.citations.map((c) => [c.number, c])))}</p>
              ))}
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
