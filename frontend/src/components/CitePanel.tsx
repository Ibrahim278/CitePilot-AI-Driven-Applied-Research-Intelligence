import { useState } from 'react'
import { bibKey, downloadText, formatCitations, STYLE_LABELS, type CitationStyle } from '../citations/formats'
import type { Paper } from '../types'

const STYLES = Object.keys(STYLE_LABELS) as CitationStyle[]

/** Copy or download references in APA, IEEE, Vancouver or BibTeX (F9). */
export function CitePanel({ papers, filename }: { papers: Paper[]; filename?: string }) {
  const [style, setStyle] = useState<CitationStyle>('apa')
  const [copied, setCopied] = useState(false)
  const text = formatCitations(papers, style)
  const name = filename ?? (papers.length === 1 ? bibKey(papers[0]) : 'references')

  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Citation style">
        {STYLES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={style === s}
            onClick={() => setStyle(s)}
            className={`rounded-md border px-2.5 py-1 text-sm ${
              style === s ? 'border-brand-600 bg-brand-50 font-medium text-brand-700' : 'border-gray-300 text-gray-600'
            }`}
          >
            {STYLE_LABELS[s]}
          </button>
        ))}
      </div>
      <pre
        aria-label="Formatted citation"
        className="mt-3 max-h-72 overflow-auto rounded-lg border border-gray-200 bg-white p-3 text-sm whitespace-pre-wrap text-gray-800"
      >
        {text}
      </pre>
      <div className="mt-2 flex gap-2 text-sm">
        <button type="button" onClick={() => void copy()} className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-50">
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => downloadText(text, `${name}.${style === 'bibtex' ? 'bib' : 'txt'}`)}
          className="rounded-md border border-gray-300 px-3 py-1 hover:bg-gray-50"
        >
          Download
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Built from the paper record (authors, title, venue, year and ids). Volume and page numbers are not in the
        record, so check them before you submit.
      </p>
    </div>
  )
}
