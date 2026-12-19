import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { DISCIPLINE_LABELS, type NetworkLink, type SearchResult } from '../types'
import { FIELD_COLORS } from './colors'
import { layoutNetwork, type GraphNode } from './layoutNetwork'

const W = 900
const H = 560

/** Interactive citation map (F20): node size = citations, colour = first field. Click to open. */
export function NetworkGraph({ results, links }: { results: SearchResult[]; links: NetworkLink[] }) {
  const navigate = useNavigate()
  const graph = useMemo(() => layoutNetwork(results, links, W, H), [results, links])
  const [hover, setHover] = useState<GraphNode | null>(null)
  const near = useMemo(() => {
    if (!hover) return null
    const ids = new Set([hover.id])
    for (const l of graph.links) {
      if (l.source.id === hover.id) ids.add(l.target.id)
      if (l.target.id === hover.id) ids.add(l.source.id)
    }
    return ids
  }, [hover, graph.links])

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Citation network of the papers in this search">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#6b7280" />
          </marker>
        </defs>
        {graph.links.map((l, i) => {
          const dim = near && !(near.has(l.source.id) && near.has(l.target.id))
          const dx = (l.target.x ?? 0) - (l.source.x ?? 0)
          const dy = (l.target.y ?? 0) - (l.source.y ?? 0)
          const len = Math.hypot(dx, dy) || 1
          const x2 = (l.target.x ?? 0) - (dx / len) * (l.target.r + 2)
          const y2 = (l.target.y ?? 0) - (dy / len) * (l.target.r + 2)
          return l.kind === 'cites' ? (
            <line
              key={i}
              x1={l.source.x}
              y1={l.source.y}
              x2={x2}
              y2={y2}
              stroke="#6b7280"
              strokeWidth={1.5}
              markerEnd="url(#arrow)"
              opacity={dim ? 0.1 : 0.8}
            />
          ) : (
            <line
              key={i}
              x1={l.source.x}
              y1={l.source.y}
              x2={l.target.x}
              y2={l.target.y}
              stroke="#9ca3af"
              strokeWidth={Math.min(4, 0.5 + l.weight * 0.3)}
              strokeDasharray="4 3"
              opacity={dim ? 0.05 : 0.45}
            />
          )
        })}
        {graph.nodes.map((n) => (
          <g
            key={n.id}
            transform={`translate(${n.x},${n.y})`}
            className="cursor-pointer"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(null)}
            onClick={() => void navigate(`/papers/${encodeURIComponent(n.id)}`)}
            onKeyDown={(e) => e.key === 'Enter' && void navigate(`/papers/${encodeURIComponent(n.id)}`)}
            tabIndex={0}
            role="link"
            aria-label={`${n.title}${n.year ? `, ${n.year}` : ''}`}
            opacity={near && !near.has(n.id) ? 0.25 : n.linked ? 1 : 0.55}
          >
            <circle r={n.r + 6} fill="transparent" />
            <circle r={n.r} fill={FIELD_COLORS[n.field]} stroke="#ffffff" strokeWidth={2} />
          </g>
        ))}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute max-w-xs rounded-md border border-gray-200 bg-white p-2 text-xs shadow-lg"
          style={{
            left: `${((hover.x ?? 0) / W) * 100}%`,
            top: `${((hover.y ?? 0) / H) * 100}%`,
            transform: 'translate(12px, 12px)',
          }}
        >
          <p className="font-medium text-gray-900">{hover.title}</p>
          <p className="text-gray-500">
            {DISCIPLINE_LABELS[hover.field]}
            {hover.year && ` · ${hover.year}`} · {hover.citations === null ? 'citations not reported' : `${hover.citations.toLocaleString()} citations`}
          </p>
        </div>
      )}
    </div>
  )
}
