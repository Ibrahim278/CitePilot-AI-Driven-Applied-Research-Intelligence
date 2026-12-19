import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { YearCount } from '../types'
import { SERIES_COLORS } from './colors'


export interface Trend {
  label: string
  data: YearCount[]
}

/** Citations per year for 2 to 4 papers on one axis (F21). Hover for exact numbers. */
export function CitationTrendsChart({ trends }: { trends: Trend[] }) {
  const years = trends.flatMap((t) => t.data.map((d) => d.year))
  const rows = []
  if (years.length) {
    for (let y = Math.min(...years); y <= Math.max(...years); y++) {
      const row: Record<string, number> = { year: y }
      trends.forEach((t, i) => {
        row[`p${i}`] = t.data.find((d) => d.year === y)?.count ?? 0
      })
      rows.push(row)
    }
  }
  return (
    <div className="h-64 w-full" role="img" aria-label="Citations per year for each paper, line chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip
            labelFormatter={(label) => `Year ${label}`}
            formatter={(value, name) => [value, trends[Number(String(name).slice(1))]?.label ?? name]}
          />
          {trends.map((t, i) => (
            <Line
              key={t.label}
              dataKey={`p${i}`}
              stroke={SERIES_COLORS[i]}
              strokeWidth={2}
              strokeDasharray={i === 3 ? '6 3' : undefined}
              dot={{ r: 3, strokeWidth: 2, fill: '#fff' }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
