// Library (F23): named collections of saved papers with personal notes, kept in this
// browser's localStorage like the search history. Each saved paper keeps a copy of
// its record and metrics, so the Library and Compare pages open without the backend.

import { useSyncExternalStore } from 'react'
import type { SearchResult } from '../types'

export interface SavedPaper {
  result: SearchResult
  note: string
  addedAt: string
}

export interface Collection {
  id: string
  name: string
  createdAt: string
  papers: SavedPaper[] // newest first
}

interface Store {
  collections: Collection[]
}

const STORAGE_KEY = 'quillverge.library.v1'
export const DEFAULT_COLLECTION = 'Saved papers'

let cache: Store | null = null
const listeners = new Set<() => void>()

const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function fresh(): Store {
  return { collections: [{ id: 'default', name: DEFAULT_COLLECTION, createdAt: new Date().toISOString(), papers: [] }] }
}

function read(): Store {
  if (cache) return cache
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<Store>) : null
    cache = parsed && Array.isArray(parsed.collections) && parsed.collections.length ? { collections: parsed.collections } : fresh()
  } catch {
    cache = fresh()
  }
  return cache
}

function write(next: Store): void {
  cache = next
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Out of space: keep it for this visit only.
  }
  for (const fn of listeners) fn()
}

const update = (id: string, fn: (c: Collection) => Collection) =>
  write({ collections: read().collections.map((c) => (c.id === id ? fn(c) : c)) })

export function createCollection(name: string): string {
  const id = newId()
  const clean = name.trim() || 'Untitled collection'
  write({ collections: [...read().collections, { id, name: clean, createdAt: new Date().toISOString(), papers: [] }] })
  return id
}

export function renameCollection(id: string, name: string): void {
  if (name.trim()) update(id, (c) => ({ ...c, name: name.trim() }))
}

export function deleteCollection(id: string): void {
  const rest = read().collections.filter((c) => c.id !== id)
  write(rest.length ? { collections: rest } : fresh())
}

export function savePaper(collectionId: string, result: SearchResult): void {
  update(collectionId, (c) =>
    c.papers.some((p) => p.result.paper.id === result.paper.id)
      ? c
      : { ...c, papers: [{ result, note: '', addedAt: new Date().toISOString() }, ...c.papers] },
  )
}

export function removePaper(collectionId: string, paperId: string): void {
  update(collectionId, (c) => ({ ...c, papers: c.papers.filter((p) => p.result.paper.id !== paperId) }))
}

export function setNote(collectionId: string, paperId: string, note: string): void {
  update(collectionId, (c) => ({
    ...c,
    papers: c.papers.map((p) => (p.result.paper.id === paperId ? { ...p, note } : p)),
  }))
}

/** Ids of the collections that hold this paper. */
export function collectionsWith(paperId: string, collections = read().collections): string[] {
  return collections.filter((c) => c.papers.some((p) => p.result.paper.id === paperId)).map((c) => c.id)
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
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

export function useLibrary(): Collection[] {
  return useSyncExternalStore(subscribe, () => read().collections)
}

/** For tests. */
export function resetLibraryCache(): void {
  cache = null
}
