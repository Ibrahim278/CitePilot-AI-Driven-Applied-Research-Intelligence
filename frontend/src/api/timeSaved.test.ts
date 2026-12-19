import { expect, test } from 'vitest'
import type { SearchResponse } from '../types'
import { estimateTimeSaved, formatMinutes } from './timeSaved'

test('estimates searching and screening time from the search itself', () => {
  const response = {
    query: 'q',
    total: 60,
    results: [],
    sources: [
      { source: 'openalex', ok: true, count: 40, error: null },
      { source: 'arxiv', ok: true, count: 10, error: null },
      { source: 'semantic_scholar', ok: false, count: 0, error: 'rate limited' },
    ],
    took_ms: 21000,
    expansion: { terms: {}, queries: ['a', 'b'], model: 'm', ai_generated: true },
    reranked: true,
  } as SearchResponse
  const t = estimateTimeSaved(response)
  expect(t.searchMinutes).toBe(3 * 2 * 3) // 3 queries, 2 databases that answered
  expect(t.screenMinutes).toBe(35) // 60 × 35 s
  expect(t.manualMinutes).toBe(53)
  expect(formatMinutes(t.manualMinutes)).toBe('53 min')
  expect(formatMinutes(125)).toBe('2 h 5 min')
  expect(formatMinutes(0.4)).toBe('under a minute')
})
