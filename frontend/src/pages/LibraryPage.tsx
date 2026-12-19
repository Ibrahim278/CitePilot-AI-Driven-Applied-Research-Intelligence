import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  createCollection,
  deleteCollection,
  removePaper,
  renameCollection,
  setNote,
  useLibrary,
  type Collection,
  type SavedPaper,
} from '../api/library'
import { CitationCount } from '../components/CitationCount'
import { CitePanel } from '../components/CitePanel'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { formatFetched } from '../types'

function NoteBox({ collectionId, item }: { collectionId: string; item: SavedPaper }) {
  const [text, setText] = useState(item.note)
  return (
    <label className="mt-2 block">
      <span className="sr-only">Note on {item.result.paper.title}</span>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== item.note && setNote(collectionId, item.result.paper.id, text)}
        rows={2}
        maxLength={2000}
        placeholder="Your notes on this paper"
        className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
      />
    </label>
  )
}

function CollectionHeader({ collection, onDeleted }: { collection: Collection; onDeleted: () => void }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [name, setName] = useState(collection.name)

  const save = (e: FormEvent) => {
    e.preventDefault()
    renameCollection(collection.id, name)
    setEditing(false)
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {editing ? (
        <form onSubmit={save} className="flex gap-2">
          <input
            aria-label="Collection name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="rounded-md border border-gray-300 px-2 py-1"
          />
          <button type="submit" className="rounded-md bg-brand-600 px-3 py-1 text-sm text-white">
            Save name
          </button>
        </form>
      ) : (
        <h2 className="text-xl font-semibold text-gray-900">{collection.name}</h2>
      )}
      <div className="flex gap-3 text-sm">
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="text-brand-700 hover:underline">
            Rename
          </button>
        )}
        {confirming ? (
          <span className="flex items-center gap-2">
            <span className="text-gray-600">Delete this collection and its notes?</span>
            <button
              type="button"
              onClick={() => {
                deleteCollection(collection.id)
                onDeleted()
              }}
              className="font-medium text-red-700 hover:underline"
            >
              Yes, delete
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="text-gray-600 hover:underline">
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="text-red-700 hover:underline">
            Delete
          </button>
        )}
      </div>
    </div>
  )
}

export default function LibraryPage() {
  const collections = useLibrary()
  const [params, setParams] = useSearchParams()
  const [newName, setNewName] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const current = collections.find((c) => c.id === params.get('c')) ?? collections[0]
  const select = (id: string) => setParams({ c: id }, { replace: true })

  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    select(createCollection(newName))
    setNewName('')
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Library</h1>
      <p className="mt-1 text-sm text-gray-600">
        Papers you saved, in collections with your own notes. Kept in this browser only.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4 text-sm">
          <ul aria-label="Collections" className="space-y-1">
            {collections.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === current.id}
                  onClick={() => select(c.id)}
                  className={`flex w-full justify-between rounded-md px-2 py-1.5 text-left ${
                    c.id === current.id ? 'bg-brand-50 font-medium text-brand-700' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="text-gray-400">{c.papers.length}</span>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={create} className="flex gap-2">
            <input
              aria-label="New collection name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={80}
              placeholder="New collection"
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1.5"
            />
            <button type="submit" className="rounded-md border border-gray-300 px-2 py-1.5 hover:bg-gray-50">
              Add
            </button>
          </form>
        </aside>

        <div>
          <CollectionHeader key={current.id} collection={current} onDeleted={() => setParams({}, { replace: true })} />
          {current.papers.length === 0 ? (
            <p className="mt-6 rounded-lg border border-dashed border-gray-300 p-6 text-center text-gray-500">
              No papers here yet. Use ☆ Save on a result or a paper page. <Link to="/search" className="text-brand-700 underline">Search</Link>
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <span className="text-gray-600">Tick 2 to 4 papers to compare them.</span>
                {picked.length >= 2 ? (
                  <Link
                    to={`/compare?${picked.map((id) => `ids=${encodeURIComponent(id)}`).join('&')}`}
                    className="rounded-md bg-brand-600 px-3 py-1 font-medium text-white"
                  >
                    Compare {picked.length} papers
                  </Link>
                ) : (
                  <span className="rounded-md bg-gray-200 px-3 py-1 text-gray-500">Compare</span>
                )}
                <Link
                  to={`/assistant?c=${encodeURIComponent(current.id)}`}
                  className="rounded-md border border-violet-200 px-3 py-1 text-violet-800 hover:bg-violet-50"
                >
                  Chat about this collection
                </Link>
              </div>
              <ul className="mt-3 space-y-3">
                {current.papers.map((item) => {
                  const { paper, metrics } = item.result
                  return (
                    <li key={paper.id} className="rounded-xl border border-gray-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 gap-3">
                          <input
                            type="checkbox"
                            aria-label={`Pick "${paper.title}" to compare`}
                            className="mt-1"
                            checked={picked.includes(paper.id)}
                            disabled={!picked.includes(paper.id) && picked.length >= 4}
                            onChange={() =>
                              setPicked((p) => (p.includes(paper.id) ? p.filter((x) => x !== paper.id) : [...p, paper.id]))
                            }
                          />
                          <div className="min-w-0">
                          <div className="flex flex-wrap gap-1.5">
                            {paper.disciplines.map((d) => (
                              <DisciplineBadge key={d} discipline={d} />
                            ))}
                          </div>
                          <Link
                            to={`/papers/${encodeURIComponent(paper.id)}`}
                            className="mt-1 block font-semibold text-gray-900 hover:text-brand-700 hover:underline"
                          >
                            {paper.title}
                          </Link>
                          <p className="text-xs text-gray-500">
                            {[paper.year, paper.venue].filter(Boolean).join(' · ')} · <CitationCount metrics={metrics} /> ·
                            saved {formatFetched(item.addedAt)}
                          </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePaper(current.id, paper.id)}
                          className="text-xs text-gray-500 hover:text-red-700"
                          aria-label={`Remove "${paper.title}" from ${current.name}`}
                        >
                          Remove
                        </button>
                      </div>
                      <NoteBox key={`${current.id}-${paper.id}`} collectionId={current.id} item={item} />
                    </li>
                  )
                })}
              </ul>
              <section aria-label="Export citations" className="mt-8">
                <h2 className="mb-3 text-lg font-semibold text-gray-900">Export this collection's citations</h2>
                <CitePanel
                  papers={current.papers.map((p) => p.result.paper)}
                  filename={current.name.replace(/[^\w-]+/g, '-').toLowerCase()}
                />
              </section>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
