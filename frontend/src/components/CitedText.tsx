import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Citation } from '../types'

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

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/

/** Paragraphs, plus "- item" and "1. item" lists, which the model sometimes writes. */
function renderBlocks(text: string, byNumber: Map<number, Citation>): ReactNode[] {
  return text
    .split(/\n\s*\n/)
    .filter((block) => block.trim())
    .flatMap((block, i) => {
      const lines = block.split('\n').filter((l) => l.trim())
      const intro = lines.filter((l) => !BULLET.test(l))
      const items = lines.filter((l) => BULLET.test(l))
      if (items.length === 0) return [<p key={i}>{renderParagraph(block.trim().replace(/\s*\n\s*/g, ' '), byNumber)}</p>]
      const ordered = /^\s*\d/.test(items[0])
      const List = ordered ? 'ol' : 'ul'
      return [
        ...(intro.length ? [<p key={`${i}p`}>{renderParagraph(intro.join(' ').trim(), byNumber)}</p>] : []),
        <List key={`${i}l`} className={`${ordered ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}>
          {items.map((item, j) => (
            <li key={j}>{renderParagraph(item.replace(BULLET, '').trim(), byNumber)}</li>
          ))}
        </List>,
      ]
    })
}

/** AI text with [n] markers turned into links to the cited papers (only retrieved ones). */
export function CitedText({ text, citations }: { text: string; citations: Citation[] }) {
  return <>{renderBlocks(text, new Map(citations.map((c) => [c.number, c])))}</>
}

/** The numbered list of papers an AI text cites. */
export function CitationList({ citations }: { citations: Citation[] }) {
  return (
    <ol className="space-y-1 text-xs text-gray-600">
      {citations.map((c) => (
        <li key={c.number}>
          <span className="font-semibold text-violet-800">[{c.number}]</span>{' '}
          <Link to={`/papers/${encodeURIComponent(c.paper_id)}`} className="hover:underline">
            {c.title}
          </Link>
          {c.year && ` (${c.year})`}
        </li>
      ))}
    </ol>
  )
}
