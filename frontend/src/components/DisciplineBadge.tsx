import { DISCIPLINE_LABELS, DISCIPLINE_STYLES, type Discipline } from '../types'

export function DisciplineBadge({ discipline }: { discipline: Discipline }) {
  const style = DISCIPLINE_STYLES[discipline]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {DISCIPLINE_LABELS[discipline]}
    </span>
  )
}
