// Typed client for the FastAPI backend. The frontend talks only to this API.

import type { Discipline, SearchResponse, SearchResult, SortBy } from '../types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init)
  if (!res.ok) {
    throw new ApiError(res.status, `GET ${path} failed with ${res.status}`)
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
