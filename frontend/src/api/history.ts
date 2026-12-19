// Search history, kept in this browser's localStorage.
//
// Each finished search is saved with its full results, and each AI answer with the
// question it answers. Opening a past search shows the saved copy at once, without
// calling the backend again. It lives in the browser, so it survives backend restarts
// and stays private to the person who searched.

import { useSyncExternalStore } from 'react'
import { DISCIPLINE_LABELS, type Answer, type Insights, type SearchResponse } from '../types'
import { searchQueryString, type SearchParams } from './client'

export interface HistoryEntry {
  /** Canonical query string of the search, also its id. */
  key: string
  params: SearchParams
  /** When the results were fetched from the backend (ISO time). */
  savedAt: string
  response: SearchResponse
}

interface Store {
  entries: HistoryEntry[] // newest first
  answers: Record<string, Answer>
  insights: Record<string, Insights>
}

const STORAGE_KEY = 'quillverge.history.v1'
export const MAX_ENTRIES = 25

const EMPTY: Store = { entries: [], answers: {}, insights: {} }
let cache: Store | null = null
const listeners = new Set<() => void>()

export const historyKey = (params: SearchParams): string => searchQueryString(params)
const answerKey = (q: string, paperIds: string[]): string => `${q.trim()}\n${paperIds.join(',')}`

function read(): Store {
  if (cache) return cache
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<Store>) : {}
    cache = {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      insights: parsed.insights && typeof parsed.insights === 'object' ? parsed.insights : {},
    }
  } catch {
    cache = EMPTY
  }
  return cache
}

/** Drop answers and insights whose question is no longer in the history. */
function prune(store: Store): Store {
  const questions = new Set(store.entries.map((e) => e.params.q.trim()))
  const keep = <T,>(record: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(record).filter(([k]) => questions.has(k.split('\n')[0])))
  return { entries: store.entries, answers: keep(store.answers), insights: keep(store.insights) }
}

function write(next: Store): void {
  let store = prune({ ...next, entries: next.entries.slice(0, MAX_ENTRIES) })
  // If the browser is out of space, forget the oldest searches until it fits.
  for (;;) {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(store))
      break
    } catch {
      if (store.entries.length <= 1) break // keep it in memory for this visit only
      store = prune({ ...store, entries: store.entries.slice(0, -1) })
    }
  }
  cache = store
  for (const fn of listeners) fn()
}

export function getEntry(params: SearchParams): HistoryEntry | undefined {
  const key = historyKey(params)
  return read().entries.find((e) => e.key === key)
}

export function saveSearch(params: SearchParams, response: SearchResponse, savedAt = new Date()): void {
  const key = historyKey(params)
  const entry: HistoryEntry = { key, params, savedAt: savedAt.toISOString(), response }
  const store = read()
  write({ ...store, entries: [entry, ...store.entries.filter((e) => e.key !== key)] })
}

export function getAnswer(q: string, paperIds: string[]): Answer | undefined {
  return read().answers[answerKey(q, paperIds)]
}

export function saveAnswer(q: string, paperIds: string[], answer: Answer): void {
  const store = read()
  write({ ...store, answers: { ...store.answers, [answerKey(q, paperIds)]: answer } })
}

export function getInsights(q: string, paperIds: string[]): Insights | undefined {
  return read().insights[answerKey(q, paperIds)]
}

export function saveInsights(q: string, paperIds: string[], insights: Insights): void {
  const store = read()
  write({ ...store, insights: { ...store.insights, [answerKey(q, paperIds)]: insights } })
}

export function removeSearch(key: string): void {
  const store = read()
  write({ ...store, entries: store.entries.filter((e) => e.key !== key) })
}

export function clearHistory(): void {
  write(EMPTY)
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  // Keep tabs in step: another tab may have searched.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    cache = null
    fn()
  }
  globalThis.addEventListener?.('storage', onStorage)
  return () => {
    listeners.delete(fn)
    globalThis.removeEventListener?.('storage', onStorage)
  }
}

/** Past searches, newest first. Re-renders when the history changes. */
export function useHistory(): HistoryEntry[] {
  return useSyncExternalStore(subscribe, () => read().entries)
}

/** For tests: forget the in-memory copy so the next read comes from storage. */
export function resetHistoryCache(): void {
  cache = null
}

/** Link to the Results page for a saved search (the page adds the result limit itself). */
export function resultsPath(params: SearchParams): string {
  return `/results?${searchQueryString({ ...params, limit: undefined }).replaceAll('+', '%20')}`
}

/** Short description of the filters a search used, such as "Civil, Electrical · since 2020". */
export function describeFilters(p: SearchParams): string {
  const parts: string[] = []
  if (p.disciplines?.length) parts.push(p.disciplines.map((d) => DISCIPLINE_LABELS[d]).join(', '))
  if (p.year_from && p.year_to) parts.push(`${p.year_from} to ${p.year_to}`)
  else if (p.year_from) parts.push(`since ${p.year_from}`)
  else if (p.year_to) parts.push(`up to ${p.year_to}`)
  if (p.min_citations) parts.push(`${p.min_citations}+ citations`)
  if (p.open_access) parts.push('open access')
  if (p.sort === 'citations') parts.push('sorted by citations')
  if (p.sort === 'year') parts.push('newest first')
  return parts.length ? parts.join(' · ') : 'All fields'
}
