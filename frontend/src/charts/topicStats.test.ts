import { describe, expect, test } from 'vitest'
import type { SearchResult } from '../types'
import { insightPapers, topicStats } from './topicStats'

const LONG = 'x'.repeat(120)

function result(id: string, fields: SearchResult['paper']['disciplines'], extra: Partial<SearchResult['paper']> = {}, score = 0.1): SearchResult {
  return {
    score,
    similarity: null,
    paper: {
      id,
      title: id,
      authors: [],
      year: 2020,
      venue: null,
      abstract: LONG,
      url: null,
      doi: null,
      arxiv_id: null,
      pubmed_id: null,
      disciplines: fields,
      open_access: null,
      sources: ['openalex'],
      ...extra,
    },
    metrics: [],
  }
}

describe('topicStats', () => {
  test('fills missing years, counts fields and keeps citation sources apart', () => {
    const a = result('a', ['civil', 'electrical'], { year: 2018, venue: 'Structures', open_access: true })
    a.metrics = [
      { paper_id: 'a', source: 'semantic_scholar', fetched_at: '2026-12-19T10:00:00Z', citation_count: 99, influential_citation_count: 3, reference_count: 1, citations_by_year: [], normalized_impact: null, citing_disciplines: [] },
      { paper_id: 'a', source: 'openalex', fetched_at: '2026-12-19T11:00:00Z', citation_count: 10, influential_citation_count: null, reference_count: 1, citations_by_year: [{ year: 2020, count: 4 }], normalized_impact: null, citing_disciplines: [] },
    ]
    const b = result('b', [], { year: 2020, venue: 'structures ' })
    const s = topicStats([a, b])
    expect(s.publicationsByYear.map((r) => r.year)).toEqual([2018, 2019, 2020])
    expect(s.publicationsByYear[0].counts.civil).toBe(1)
    expect(s.fieldCounts.other).toBe(1)
    expect(s.crossField).toBe(1)
    expect(s.topCited[0].metrics.source).toBe('openalex') // OpenAlex first, never summed with S2
    expect(s.topCited[0].metrics.citation_count).toBe(10)
    expect(s.citationSources).toEqual({ openalex: 1 })
    expect(s.citationsByYear).toEqual([{ year: 2020, count: 4 }])
    expect(s.topVenues).toEqual([{ name: 'Structures', papers: 2 }])
    expect(s.openAccess).toEqual({ open: 1, closed: 0, unknown: 1 })
  })
})

describe('insightPapers', () => {
  test('takes papers from each field in turn and skips papers without abstracts', () => {
    const results = [
      result('c1', ['civil'], {}, 0.9),
      result('c2', ['civil'], {}, 0.8),
      result('c3', ['civil'], {}, 0.7),
      result('h1', ['health_care'], {}, 0.5),
      result('e1', ['electrical'], { abstract: 'short' }, 0.6),
    ]
    expect(insightPapers(results, 3)).toEqual(['c1', 'h1', 'c2'])
  })
})
