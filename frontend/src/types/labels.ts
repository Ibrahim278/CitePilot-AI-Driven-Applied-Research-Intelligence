import type { Discipline, PaperMetrics, Source } from './paper'

export const SOURCE_LABELS: Record<Source, string> = {
  openalex: 'OpenAlex',
  semantic_scholar: 'Semantic Scholar',
  arxiv: 'arXiv',
  pubmed: 'PubMed',
  ieee_xplore: 'IEEE Xplore',
  openreview: 'OpenReview',
}

export const DISCIPLINES: Exclude<Discipline, 'other'>[] = [
  'mechanical',
  'civil',
  'electrical',
  'health_care',
]

/** Tailwind classes per discipline, matching the favicon colours. */
export const DISCIPLINE_STYLES: Record<Discipline, { dot: string; badge: string }> = {
  mechanical: { dot: 'bg-mechanical', badge: 'border-mechanical/40 bg-mechanical/10 text-[#a35f00]' },
  civil: { dot: 'bg-civil', badge: 'border-civil/40 bg-civil/10 text-[#1f6b2e]' },
  electrical: { dot: 'bg-electrical', badge: 'border-electrical/40 bg-electrical/10 text-[#13568f]' },
  health_care: { dot: 'bg-health', badge: 'border-health/40 bg-health/10 text-[#a0204f]' },
  other: { dot: 'bg-gray-400', badge: 'border-gray-300 bg-gray-100 text-gray-600' },
}

/** Order in which sources are read for a single citation count (never mixed). */
const CITATION_SOURCE_ORDER: Source[] = ['openalex', 'semantic_scholar']

/** The metrics entry to show as "the" citation count, with its source. */
export function primaryMetrics(metrics: PaperMetrics[]): PaperMetrics | undefined {
  for (const source of CITATION_SOURCE_ORDER) {
    const m = metrics.find((x) => x.source === source && x.citation_count !== null)
    if (m) return m
  }
  return undefined
}

export function formatFetched(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
