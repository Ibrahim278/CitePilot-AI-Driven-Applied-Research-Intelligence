import { DISCIPLINE_LABELS, DISCIPLINE_STYLES, DISCIPLINES, type Discipline } from '../types'

interface Props {
  value: Discipline[]
  onChange: (next: Discipline[]) => void
  counts?: Partial<Record<Discipline, number>>
}

/** Toggle chips for the four fields. An empty selection means all fields. */
export function DisciplinePicker({ value, onChange, counts }: Props) {
  const toggle = (d: Discipline) =>
    onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d])
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Fields">
      {DISCIPLINES.map((d) => {
        const on = value.includes(d)
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(d)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${
              on ? DISCIPLINE_STYLES[d].badge + ' font-medium' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${DISCIPLINE_STYLES[d].dot}`} aria-hidden="true" />
            {DISCIPLINE_LABELS[d]}
            {counts && <span className="text-xs text-gray-500">{counts[d] ?? 0}</span>}
          </button>
        )
      })}
    </div>
  )
}
