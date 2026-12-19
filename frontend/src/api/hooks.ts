import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Discipline, ReviewIn, SearchResult } from '../types'
import {
  ApiError,
  getAiReview,
  getHealth,
  getPaper,
  getPublicReviews,
  getReviews,
  getSummary,
  getTerms,
  postAnswer,
  postCompare,
  postInsights,
  postNetwork,
  postReview,
  searchPapers,
  type SearchParams,
} from './client'
import { getAnswer, getEntry, getInsights, saveAnswer, saveInsights, saveSearch } from './history'

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false })
}

/**
 * Search results. A search already in the history opens from the saved copy without
 * calling the backend; `refetch()` runs it again and saves the new results.
 */
export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: ['search', params],
    queryFn: async () => {
      const response = await searchPapers(params)
      saveSearch(params, response)
      return response
    },
    enabled: params.q.trim().length >= 2,
    initialData: () => getEntry(params)?.response,
    initialDataUpdatedAt: () => {
      const saved = getEntry(params)
      return saved ? Date.parse(saved.savedAt) : undefined
    },
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  })
}

export function usePaper(id: string) {
  return useQuery({
    queryKey: ['paper', id],
    queryFn: () => getPaper(id),
    enabled: id.length > 0,
    staleTime: 10 * 60 * 1000,
  })
}

/** Do not retry errors that will not change (no key, no abstract, not found). */
const retryUnlessClientError = (count: number, error: Error) =>
  !(error instanceof ApiError && [404, 422, 503].includes(error.status)) && count < 1

export function useSummary(id: string, enabled = true) {
  return useQuery({
    queryKey: ['summary', id],
    queryFn: () => getSummary(id),
    enabled: enabled && id.length > 0,
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

export function useAnswer(q: string, paperIds: string[]) {
  return useQuery({
    queryKey: ['answer', q, paperIds],
    queryFn: async () => {
      const answer = await postAnswer(q, paperIds)
      saveAnswer(q, paperIds, answer)
      return answer
    },
    enabled: q.length >= 2 && paperIds.length > 0,
    initialData: () => getAnswer(q, paperIds),
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

/** Cross-field insights for a search (F8). Saved in the history like answers. */
export function useInsights(q: string, paperIds: string[], enabled = true) {
  return useQuery({
    queryKey: ['insights', q, paperIds],
    queryFn: async () => {
      const insights = await postInsights(q, paperIds)
      saveInsights(q, paperIds, insights)
      return insights
    },
    enabled: enabled && q.length >= 2 && paperIds.length >= 2,
    initialData: () => getInsights(q, paperIds),
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

export function useReviews(id: string) {
  return useQuery({ queryKey: ['reviews', id], queryFn: () => getReviews(id), enabled: id.length > 0 })
}

export function useAddReview(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (review: ReviewIn) => postReview(id, review),
    onSuccess: (summary) => client.setQueryData(['reviews', id], summary),
  })
}

export function useAiReview(id: string, enabled = true) {
  return useQuery({
    queryKey: ['ai-review', id],
    queryFn: () => getAiReview(id),
    enabled: enabled && id.length > 0,
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

export function usePublicReviews(id: string) {
  return useQuery({
    queryKey: ['public-reviews', id],
    queryFn: () => getPublicReviews(id),
    enabled: id.length > 0,
    staleTime: Infinity,
    retry: false,
  })
}

/** A paper's terms explained for another field (F7). Runs only when asked. */
export function useTerms(id: string, to: Discipline, term: string, enabled: boolean) {
  return useQuery({
    queryKey: ['terms', id, to, term],
    queryFn: () => getTerms(id, to, term || undefined),
    enabled: enabled && id.length > 0,
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

/** Several papers at once. `saved` (from the Library) shows at once while fresh data loads. */
export function usePapers(ids: string[], saved: Map<string, SearchResult>) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ['paper', id],
      queryFn: () => getPaper(id),
      staleTime: 10 * 60 * 1000,
      placeholderData: saved.get(id),
    })),
  })
}

/** AI summary of differences between 2 to 4 papers (F21). */
export function useComparison(paperIds: string[]) {
  return useQuery({
    queryKey: ['compare', paperIds],
    queryFn: () => postCompare(paperIds),
    enabled: paperIds.length >= 2,
    staleTime: Infinity,
    retry: retryUnlessClientError,
  })
}

/** Citation links among a search's papers (F20), from OpenAlex. */
export function useNetwork(paperIds: string[]) {
  return useQuery({
    queryKey: ['network', paperIds],
    queryFn: () => postNetwork(paperIds),
    enabled: paperIds.length >= 2,
    staleTime: Infinity,
    retry: false,
  })
}
