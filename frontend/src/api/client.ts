// Typed client for the FastAPI backend. The frontend talks only to this API.

import type {
  AIReview,
  Answer,
  ChatMessage,
  ChatReply,
  Comparison,
  Insights,
  Network,
  Discipline,
  PaperSummary,
  PublicReviews,
  ReviewIn,
  ReviewSummary,
  SearchResponse,
  SearchResult,
  SortBy,
  TermTranslation,
} from '../types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown }
    if (typeof body.detail === 'string') return body.detail
  } catch {
    // not JSON
  }
  return fallback
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init)
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `GET ${path} failed with ${res.status}`))
  }
  return (await res.json()) as T
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res, `POST ${path} failed with ${res.status}`))
  }
  return (await res.json()) as T
}

export interface Health {
  status: string
  version: string
  llm_model: string
  llm_configured: boolean
}

export const getHealth = (): Promise<Health> => apiGet<Health>('/health')

// ---------------------------------------------------------------- search

export interface SearchParams {
  q: string
  disciplines?: Discipline[]
  sort?: SortBy
  year_from?: number
  year_to?: number
  open_access?: boolean
  min_citations?: number
  limit?: number
}

export function searchQueryString(p: SearchParams): string {
  const qs = new URLSearchParams({ q: p.q })
  for (const d of p.disciplines ?? []) qs.append('disciplines', d)
  if (p.sort && p.sort !== 'relevance') qs.set('sort', p.sort)
  if (p.year_from) qs.set('year_from', String(p.year_from))
  if (p.year_to) qs.set('year_to', String(p.year_to))
  if (p.open_access) qs.set('open_access', 'true')
  if (p.min_citations) qs.set('min_citations', String(p.min_citations))
  if (p.limit) qs.set('limit', String(p.limit))
  return qs.toString()
}

export const searchPapers = (p: SearchParams): Promise<SearchResponse> =>
  apiGet<SearchResponse>(`/search?${searchQueryString(p)}`)

/** Paper ids look like `doi:10.1000/xyz`; keep `/` and `:` readable in the path. */
export const paperPath = (id: string): string =>
  encodeURIComponent(id).replaceAll('%2F', '/').replaceAll('%3A', ':')

export const getPaper = (id: string): Promise<SearchResult> =>
  apiGet<SearchResult>(`/papers/${paperPath(id)}`)

export const getSummary = (id: string): Promise<PaperSummary> =>
  apiGet<PaperSummary>(`/papers/${paperPath(id)}/summary`)

export const postAnswer = (q: string, paperIds: string[]): Promise<Answer> =>
  apiPost<Answer>('/answer', { q, paper_ids: paperIds })

export const getReviews = (id: string): Promise<ReviewSummary> =>
  apiGet<ReviewSummary>(`/papers/${paperPath(id)}/reviews`)

export const postReview = (id: string, review: ReviewIn): Promise<ReviewSummary> =>
  apiPost<ReviewSummary>(`/papers/${paperPath(id)}/reviews`, review)

export const getAiReview = (id: string): Promise<AIReview> =>
  apiGet<AIReview>(`/papers/${paperPath(id)}/ai-review`)

export const getPublicReviews = (id: string): Promise<PublicReviews> =>
  apiGet<PublicReviews>(`/papers/${paperPath(id)}/public-reviews`)

export const postInsights = (q: string, paperIds: string[]): Promise<Insights> =>
  apiPost<Insights>('/insights', { q, paper_ids: paperIds })

export function getTerms(id: string, to: Discipline, term?: string): Promise<TermTranslation> {
  const qs = new URLSearchParams({ to })
  if (term) qs.set('term', term)
  return apiGet<TermTranslation>(`/papers/${paperPath(id)}/terms?${qs.toString()}`)
}

export const postCompare = (paperIds: string[]): Promise<Comparison> =>
  apiPost<Comparison>('/compare', { paper_ids: paperIds })

export const postNetwork = (paperIds: string[]): Promise<Network> =>
  apiPost<Network>('/network', { paper_ids: paperIds })

export const postChat = (paperIds: string[], messages: ChatMessage[]): Promise<ChatReply> =>
  apiPost<ChatReply>('/chat', { paper_ids: paperIds, messages })
