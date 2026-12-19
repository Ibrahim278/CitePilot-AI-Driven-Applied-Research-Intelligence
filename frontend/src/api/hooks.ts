import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReviewIn } from '../types'
import {
  ApiError,
  getAiReview,
  getHealth,
  getPaper,
  getPublicReviews,
  getReviews,
  getSummary,
  postAnswer,
  postReview,
  searchPapers,
  type SearchParams,
} from './client'

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false })
}

export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: ['search', params],
    queryFn: () => searchPapers(params),
    enabled: params.q.trim().length >= 2,
    staleTime: 10 * 60 * 1000,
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
    queryFn: () => postAnswer(q, paperIds),
    enabled: q.length >= 2 && paperIds.length > 0,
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
