import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { YearCount } from '../types'

const BRAND_600 = '#3b5bdb' // SVG fill attributes cannot read CSS variables

/** Add zero rows for missing years so the time axis has no gaps. */
function fillYears(data: YearCount[]): YearCount[] {
  if (data.length === 0) return data
  const byYear = new Map(data.map((d) => [d.year, d.count]))
  const years = data.map((d) => d.year)
  const out: YearCount[] = []
  for (let y = Math.min(...years); y <= Math.max(...years); y++) out.push({ year: y, count: byYear.get(y) ?? 0 })
  return out
}

/** Citations per year (F13). Hover a bar for the exact number. */
export function CitationsByYearChart({ data }: { data: YearCount[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Citations per year bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={fillYears(data)} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip
            cursor={{ fill: 'rgba(59, 91, 219, 0.08)' }}
            formatter={(value) => [value, 'Citations']}
            labelFormatter={(label) => `Year ${label}`}
          />
          <Bar dataKey="count" fill={BRAND_600} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
