// Mirrors backend/app/schemas/paper.py. Keep the two in sync.

export type Discipline = 'mechanical' | 'civil' | 'electrical' | 'health_care' | 'other'

export type Source =
  | 'openalex'
  | 'semantic_scholar'
  | 'arxiv'
  | 'pubmed'
  | 'ieee_xplore'
  | 'openreview'

export interface Author {
  name: string
  affiliation: string | null
}

export interface Paper {
  id: string
  title: string
  authors: Author[]
  year: number | null
  venue: string | null
  abstract: string | null
  url: string | null
  doi: string | null
  arxiv_id: string | null
  pubmed_id: string | null
  disciplines: Discipline[]
  open_access: boolean | null
  sources: Source[]
}

export interface YearCount {
  year: number
  count: number
}

export interface DisciplineCount {
  discipline: Discipline
  count: number
}

export interface PaperMetrics {
  paper_id: string
  /** Where these numbers came from. Always show it in the UI. */
  source: Source
  /** ISO 8601 UTC time the numbers were fetched. Always show it in the UI. */
  fetched_at: string
  citation_count: number | null
  influential_citation_count: number | null
  reference_count: number | null
  citations_by_year: YearCount[]
  normalized_impact: number | null
  citing_disciplines: DisciplineCount[]
}

export const DISCIPLINE_LABELS: Record<Discipline, string> = {
  mechanical: 'Mechanical',
  civil: 'Civil',
  electrical: 'Electrical',
  health_care: 'Health Care',
  other: 'Other',
}
