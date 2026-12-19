// Research time saved (F25): a rough, openly stated estimate of the manual work one
// search replaces. Every number below is either measured from the search itself or a
// named assumption that the UI shows next to the result.

import type { SearchResponse } from '../types'

/** Mean time to screen one title and abstract, measured by Howard et al. (2020). */
export const SECONDS_PER_ABSTRACT = 35
export const SCREENING_SOURCE = {
  label: 'Howard et al. 2020, Environment International',
  url: 'https://doi.org/10.1016/j.envint.2020.105623',
}
/** Our assumption: write, run and export one query in one database by hand. */
export const MINUTES_PER_QUERY = 3

export interface TimeSaved {
  queries: number
  databases: number
  records: number
  searchMinutes: number
  screenMinutes: number
  manualMinutes: number
  quillvergeSeconds: number
}

export function estimateTimeSaved(response: SearchResponse): TimeSaved {
  const queries = 1 + (response.expansion?.queries.length ?? 0)
  const databases = response.sources.filter((s) => s.ok).length
  const records = response.total
  const searchMinutes = queries * databases * MINUTES_PER_QUERY
  const screenMinutes = (records * SECONDS_PER_ABSTRACT) / 60
  return {
    queries,
    databases,
    records,
    searchMinutes,
    screenMinutes,
    manualMinutes: searchMinutes + screenMinutes,
    quillvergeSeconds: response.took_ms / 1000,
  }
}

export function formatMinutes(minutes: number): string {
  if (minutes < 1) return 'under a minute'
  if (minutes < 60) return `${Math.round(minutes)} min`
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return m ? `${h} h ${m} min` : `${h} h`
}
