import { DISCIPLINE_LABELS, DISCIPLINES, type QueryExpansion } from '../types'
import { AiLabel } from './AiLabel'

/** The AI-expanded search terms per field (F3). */
export function ExpansionTerms({ expansion }: { expansion: QueryExpansion }) {
  const fields = DISCIPLINES.filter((d) => expansion.terms[d]?.length)
  if (fields.length === 0) return null
  return (
    <details className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
      <summary className="cursor-pointer text-gray-700">
        Also searched with each field's terms <AiLabel />
      </summary>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {fields.map((d) => (
          <div key={d}>
            <dt className="text-xs font-medium text-gray-500">{DISCIPLINE_LABELS[d]}</dt>
            <dd className="text-gray-800">{expansion.terms[d]?.join(', ')}</dd>
          </div>
        ))}
      </dl>
      {expansion.queries.length > 0 && (
        <p className="mt-2 text-xs text-gray-500">Extra queries: {expansion.queries.join('; ')}</p>
      )}
    </details>
  )
}
