import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getHealth, getPaper, searchPapers, type SearchParams } from './client'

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
