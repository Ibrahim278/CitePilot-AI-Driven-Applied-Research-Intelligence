// Mirrors backend/app/schemas/search.py. Keep the two in sync.

import type { Paper, PaperMetrics, Source } from './paper'

export interface SearchResult {
  paper: Paper
  /** One entry per source that reported metrics. Never merge them. */
  metrics: PaperMetrics[]
  score: number
}

export interface SourceStatus {
  source: Source
  ok: boolean
  count: number
  error: string | null
}

export interface SearchResponse {
  query: string
  total: number
  results: SearchResult[]
  sources: SourceStatus[]
  took_ms: number
}

export type SortBy = 'relevance' | 'citations' | 'year'
