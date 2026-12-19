import { useState, type FormEvent } from 'react'
import { useTerms } from '../api/hooks'
import { DISCIPLINE_LABELS, DISCIPLINES, type Discipline } from '../types'
import { AiLabel } from './AiLabel'

/** Explain this paper's jargon in the words of another field (F7). */
export function TermTranslator({ paperId, fields, hasAbstract }: { paperId: string; fields: Discipline[]; hasAbstract: boolean }) {
  const [to, setTo] = useState<Discipline>(DISCIPLINES.find((d) => !fields.includes(d)) ?? 'civil')
  const [draft, setDraft] = useState('')
  const [asked, setAsked] = useState<{ to: Discipline; term: string } | null>(null)
  const { data, isFetching, isError, error } = useTerms(paperId, asked?.to ?? to, asked?.term ?? '', asked !== null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setAsked({ to, term: draft.trim() })
  }

  return (
    <section aria-label="Explain terms" className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900">Explain the terms for another field</h2>
        {data && <AiLabel model={data.model} generatedAt={data.generated_at} />}
      </div>
      {!hasAbstract ? (
        <p className="mt-2 text-sm text-gray-600">No abstract is available, so there are no terms to explain.</p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2 text-sm">
          <label>
            <span className="mb-1 block text-gray-600">I work in</span>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value as Discipline)}
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5"
            >
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>
                  {DISCIPLINE_LABELS[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-48 flex-1">
            <span className="mb-1 block text-gray-600">Term (leave empty for the key terms)</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={80}
              placeholder="e.g. resonance frequency"
              className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5"
            />
          </label>
          <button type="submit" disabled={isFetching} className="rounded-md bg-brand-600 px-3 py-1.5 font-medium text-white disabled:opacity-60">
            {isFetching ? 'Explaining…' : 'Explain'}
          </button>
        </form>
      )}
      {isError && <p className="mt-3 text-sm text-gray-600">{error.message}</p>}
      {data && !isFetching && (
        <>
          <dl className="mt-4 space-y-3">
            {data.terms.map((t) => (
              <div key={t.term} className="rounded-lg border border-violet-100 bg-white p-3">
                <dt className="font-semibold text-gray-900">{t.term}</dt>
                <dd className="mt-1 space-y-1 text-sm text-gray-700">
                  <p>{t.meaning}</p>
                  <p>
                    <span className="font-medium text-gray-900">For {DISCIPLINE_LABELS[data.to_field]}:</span> {t.analogy}
                  </p>
                  {t.equivalents.length > 0 && (
                    <p className="text-xs text-gray-500">Your field may call it: {t.equivalents.join(', ')}</p>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-gray-500">Explained from this paper's title and abstract only.</p>
        </>
      )}
    </section>
  )
}
