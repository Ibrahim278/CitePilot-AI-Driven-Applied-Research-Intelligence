import type { Answer, SearchResponse } from '../types'
import { getAnswer, getEntry, MAX_ENTRIES, removeSearch, resetHistoryCache, saveAnswer, saveSearch, historyKey } from './history'

const response = (query: string): SearchResponse => ({
  query,
  total: 0,
  results: [],
  sources: [],
  took_ms: 1,
  expansion: null,
  reranked: false,
})

const answer: Answer = {
  ai_generated: true,
  model: 'claude-opus-5-5',
  generated_at: '2026-12-19T16:00:00Z',
  question: 'q',
  text: 'x',
  citations: [],
}

test('saves, reloads from storage and keeps the newest searches first', () => {
  saveSearch({ q: 'a' }, response('a'))
  saveSearch({ q: 'b' }, response('b'))
  saveSearch({ q: 'a' }, response('a2')) // the same search again moves to the top
  resetHistoryCache()
  expect(getEntry({ q: 'a' })?.response.query).toBe('a2')
  const stored = JSON.parse(localStorage.getItem('quillverge.history.v1')!) as { entries: { key: string }[] }
  expect(stored.entries.map((e) => e.key)).toEqual([historyKey({ q: 'a' }), historyKey({ q: 'b' })])
})

test('filters are part of the key', () => {
  saveSearch({ q: 'a', disciplines: ['civil'] }, response('civil'))
  expect(getEntry({ q: 'a' })).toBeUndefined()
  expect(getEntry({ q: 'a', disciplines: ['civil'] })?.response.query).toBe('civil')
})

test(`keeps at most ${MAX_ENTRIES} searches`, () => {
  for (let i = 0; i <= MAX_ENTRIES; i++) saveSearch({ q: `q${i}` }, response(`q${i}`))
  expect(getEntry({ q: 'q0' })).toBeUndefined()
  expect(getEntry({ q: `q${MAX_ENTRIES}` })).toBeDefined()
})

test('answers are dropped with their search', () => {
  saveSearch({ q: 'a' }, response('a'))
  saveAnswer('a', ['doi:1'], answer)
  expect(getAnswer('a', ['doi:1'])).toEqual(answer)
  expect(getAnswer('a', ['doi:2'])).toBeUndefined()
  removeSearch(historyKey({ q: 'a' }))
  expect(getAnswer('a', ['doi:1'])).toBeUndefined()
})

test('drops the oldest searches when storage is full', () => {
  saveSearch({ q: 'old' }, response('old'))
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  saveSearch({ q: 'new' }, response('new'))
  setItem.mockRestore()
  resetHistoryCache()
  expect(getEntry({ q: 'new' })).toBeDefined()
  expect(getEntry({ q: 'old' })).toBeUndefined()
})
