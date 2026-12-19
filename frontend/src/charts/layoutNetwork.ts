// Static force-directed layout for the citation network (F20), worked out once with d3-force.

import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force'
import { primaryMetrics, type Discipline, type NetworkLink, type SearchResult } from '../types'

export interface GraphNode extends SimulationNodeDatum {
  id: string
  title: string
  year: number | null
  field: Discipline
  citations: number | null
  r: number
  linked: boolean
}

export interface GraphLink {
  source: GraphNode
  target: GraphNode
  kind: NetworkLink['kind']
  weight: number
}

export function layoutNetwork(
  results: SearchResult[],
  links: NetworkLink[],
  width: number,
  height: number,
): { nodes: GraphNode[]; links: GraphLink[] } {
  const linkedIds = new Set(links.flatMap((l) => [l.source, l.target]))
  const max = Math.max(1, ...results.map((r) => primaryMetrics(r.metrics)?.citation_count ?? 0))
  const nodes: GraphNode[] = results.map((r, i) => {
    const citations = primaryMetrics(r.metrics)?.citation_count ?? null
    const angle = (i / results.length) * Math.PI * 2
    return {
      id: r.paper.id,
      title: r.paper.title,
      year: r.paper.year,
      field: r.paper.disciplines[0] ?? 'other',
      citations,
      r: 5 + 13 * Math.sqrt((citations ?? 0) / max),
      linked: linkedIds.has(r.paper.id),
      x: width / 2 + Math.cos(angle) * width * 0.3,
      y: height / 2 + Math.sin(angle) * height * 0.3,
    }
  })
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const graphLinks: GraphLink[] = links
    .filter((l) => byId.has(l.source) && byId.has(l.target))
    .map((l) => ({ source: byId.get(l.source)!, target: byId.get(l.target)!, kind: l.kind, weight: l.weight }))

  forceSimulation(nodes)
    .force(
      'link',
      forceLink<GraphNode, GraphLink>(graphLinks)
        .distance((l) => (l.kind === 'cites' ? 70 : 110))
        .strength((l) => (l.kind === 'cites' ? 0.6 : Math.min(0.4, 0.08 * l.weight))),
    )
    .force('charge', forceManyBody().strength(-90))
    .force('collide', forceCollide<GraphNode>((n) => n.r + 3))
    // Unlinked papers drift to the edge; linked ones gather in the middle.
    .force('x', forceX<GraphNode>(width / 2).strength((n) => (n.linked ? 0.06 : 0.02)))
    .force('y', forceY<GraphNode>(height / 2).strength((n) => (n.linked ? 0.08 : 0.03)))
    .stop()
    .tick(300)

  for (const n of nodes) {
    n.x = Math.max(n.r + 2, Math.min(width - n.r - 2, n.x ?? 0))
    n.y = Math.max(n.r + 2, Math.min(height - n.r - 2, n.y ?? 0))
  }
  return { nodes, links: graphLinks }
}
