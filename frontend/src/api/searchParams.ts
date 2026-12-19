// Read a search from the page URL, so Results, Insights and Analytics share one link format.

import { useSearchParams } from 'react-router'
import { useMemo } from 'react'
import { DISCIPLINES, type Discipline, type SortBy } from '../types'
import { searchQueryString, type SearchParams } from './client'
import { useHistory } from './history'

export const SORTS: { value: SortBy; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'citations', label: 'Citations' },
  { value: 'year', label: 'Newest' },
]

const num = (v: string | null): number | undefined => (v && /^\d+$/.test(v) ? Number(v) : undefined)

/** Results asks for this many papers; Insights and Analytics read the same search. */
export const RESULT_LIMIT = 60

export function readSearchParams(params: URLSearchParams): SearchParams {
  const sort = params.get('sort')
  return {
    q: params.get('q') ?? '',
    disciplines: params.getAll('disciplines').filter((d): d is Discipline => (DISCIPLINES as string[]).includes(d)),
    sort: SORTS.some((s) => s.value === sort) ? (sort as SortBy) : 'relevance',
    year_from: num(params.get('year_from')),
    year_to: num(params.get('year_to')),
    open_access: params.get('open_access') === 'true' || undefined,
    min_citations: num(params.get('min_citations')),
    limit: RESULT_LIMIT,
  }
}

/** Link to a page (such as `/insights`) for the given search. */
export function pagePath(page: string, params: SearchParams): string {
  return `${page}?${searchQueryString({ ...params, limit: undefined }).replaceAll('+', '%20')}`
}

/**
 * The search a page should show: the one in the URL, or else the latest saved search.
 * `fromHistory` is true when the URL named none and the latest search was used.
 */
export function useCurrentSearch(): { search: SearchParams | null; fromHistory: boolean } {
  const [params] = useSearchParams()
  const history = useHistory()
  return useMemo(() => {
    const fromUrl = readSearchParams(params)
    if (fromUrl.q) return { search: fromUrl, fromHistory: false }
    const latest = history[0]
    return latest
      ? { search: { ...latest.params, limit: RESULT_LIMIT }, fromHistory: true }
      : { search: null, fromHistory: false }
  }, [params, history])
}
