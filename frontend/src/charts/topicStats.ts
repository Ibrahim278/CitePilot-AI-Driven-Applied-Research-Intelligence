// Topic analytics (F19), worked out in the browser from one search's results.
// Citation numbers keep their source: each paper's count comes from one named
// source (OpenAlex first, then Semantic Scholar) and yearly counts from OpenAlex only.

import {
  DISCIPLINES,
  primaryMetrics,
  type Discipline,
  type PaperMetrics,
  type SearchResult,
  type Source,
} from '../types'

export type Field = Discipline

export interface YearRow {
  year: number
  total: number
  /** Papers per field that year. A paper tagged with two fields counts in both. */
  counts: Record<Field, number>
}

export interface CitedPaper {
  id: string
  title: string
  year: number | null
  disciplines: Discipline[]
  metrics: PaperMetrics
}

export interface Ranked {
  name: string
  papers: number
}

export interface TopicStats {
  papers: number
  yearRange: [number, number] | null
  fieldCounts: Record<Field, number>
  crossField: number
  openAccess: { open: number; closed: number; unknown: number }
  publicationsByYear: YearRow[]
  citationsByYear: { year: number; count: number }[]
  /** How many papers have yearly citation counts (all from OpenAlex). */
  citationsByYearPapers: number
  citationsFetchedAt: string | null
  topCited: CitedPaper[]
  citationSources: Partial<Record<Source, number>>
  topAuthors: Ranked[]
  topVenues: Ranked[]
}

export const FIELDS: Field[] = [...DISCIPLINES, 'other']

const zeroCounts = (): Record<Field, number> => ({ mechanical: 0, civil: 0, electrical: 0, health_care: 0, other: 0 })

function rank(counts: Map<string, { name: string; papers: number }>, top: number): Ranked[] {
  return [...counts.values()]
    .filter((r) => r.papers > 1 || counts.size <= top)
    .sort((a, b) => b.papers - a.papers || a.name.localeCompare(b.name))
    .slice(0, top)
}

function tally(map: Map<string, { name: string; papers: number }>, name: string | null | undefined): void {
  const clean = name?.trim()
  if (!clean) return
  const key = clean.toLowerCase()
  const row = map.get(key) ?? { name: clean, papers: 0 }
  row.papers += 1
  map.set(key, row)
}

export function topicStats(results: SearchResult[], top = 8): TopicStats {
  const fieldCounts = zeroCounts()
  const openAccess = { open: 0, closed: 0, unknown: 0 }
  const byYear = new Map<number, YearRow>()
  const citesByYear = new Map<number, number>()
  const authors = new Map<string, { name: string; papers: number }>()
  const venues = new Map<string, { name: string; papers: number }>()
  const citationSources: Partial<Record<Source, number>> = {}
  const cited: CitedPaper[] = []
  let crossField = 0
  let citationsByYearPapers = 0
  let citationsFetchedAt: string | null = null

  for (const { paper, metrics } of results) {
    const fields = paper.disciplines.length ? paper.disciplines : (['other'] as Field[])
    for (const f of fields) fieldCounts[f] += 1
    if (fields.filter((f) => f !== 'other').length > 1) crossField += 1

    if (paper.open_access === true) openAccess.open += 1
    else if (paper.open_access === false) openAccess.closed += 1
    else openAccess.unknown += 1

    if (paper.year) {
      const row = byYear.get(paper.year) ?? { year: paper.year, total: 0, counts: zeroCounts() }
      row.total += 1
      for (const f of fields) row.counts[f] += 1
      byYear.set(paper.year, row)
    }

    for (const a of paper.authors) tally(authors, a.name)
    tally(venues, paper.venue)

    const main = primaryMetrics(metrics)
    if (main) {
      citationSources[main.source] = (citationSources[main.source] ?? 0) + 1
      cited.push({ id: paper.id, title: paper.title, year: paper.year, disciplines: paper.disciplines, metrics: main })
    }

    const openalex = metrics.find((m) => m.source === 'openalex' && m.citations_by_year.length > 0)
    if (openalex) {
      citationsByYearPapers += 1
      if (!citationsFetchedAt || openalex.fetched_at > citationsFetchedAt) citationsFetchedAt = openalex.fetched_at
      for (const { year, count } of openalex.citations_by_year) citesByYear.set(year, (citesByYear.get(year) ?? 0) + count)
    }
  }

  const years = [...byYear.keys()]
  const publicationsByYear: YearRow[] = []
  if (years.length) {
    const [lo, hi] = [Math.min(...years), Math.max(...years)]
    for (let y = lo; y <= hi; y++) publicationsByYear.push(byYear.get(y) ?? { year: y, total: 0, counts: zeroCounts() })
  }

  return {
    papers: results.length,
    yearRange: years.length ? [Math.min(...years), Math.max(...years)] : null,
    fieldCounts,
    crossField,
    openAccess,
    publicationsByYear,
    citationsByYear: [...citesByYear.entries()].sort(([a], [b]) => a - b).map(([year, count]) => ({ year, count })),
    citationsByYearPapers,
    citationsFetchedAt,
    topCited: cited.sort((a, b) => (b.metrics.citation_count ?? 0) - (a.metrics.citation_count ?? 0)).slice(0, top),
    citationSources,
    topAuthors: rank(authors, top),
    topVenues: rank(venues, top),
  }
}

/**
 * Papers for the Insights prompt: the best-ranked papers with abstracts, taken in turn
 * from each field so every field in the results is represented.
 */
export function insightPapers(results: SearchResult[], max = 12): string[] {
  const usable = [...results].sort((a, b) => b.score - a.score).filter((r) => (r.paper.abstract?.length ?? 0) >= 100)
  const queues = FIELDS.map((f) => usable.filter((r) => (r.paper.disciplines[0] ?? 'other') === f)).filter((q) => q.length)
  const picked: string[] = []
  while (picked.length < max && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift()
      if (next && picked.length < max) picked.push(next.paper.id)
    }
  }
  return picked
}
