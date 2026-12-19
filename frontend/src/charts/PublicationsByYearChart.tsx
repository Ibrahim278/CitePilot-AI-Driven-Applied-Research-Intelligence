import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DISCIPLINE_LABELS } from '../types'
import { FIELD_COLORS } from './colors'
import type { Field, YearRow } from './topicStats'

/** Papers per year, stacked by field (F19). Hover a bar for the numbers. */
export function PublicationsByYearChart({ data, fields }: { data: YearRow[]; fields: Field[] }) {
  const rows = data.map((r) => ({ year: r.year, ...r.counts }))
  return (
    <div className="h-64 w-full" role="img" aria-label="Papers per year by field, stacked bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip
            cursor={{ fill: 'rgba(59, 91, 219, 0.08)' }}
            labelFormatter={(label) => `Year ${label}`}
            formatter={(value, name) => [value, DISCIPLINE_LABELS[name as Field] ?? name]}
          />
          {fields.map((f, i) => (
            <Bar
              key={f}
              dataKey={f}
              stackId="papers"
              fill={FIELD_COLORS[f]}
              stroke="#ffffff"
              strokeWidth={1}
              radius={i === fields.length - 1 ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
