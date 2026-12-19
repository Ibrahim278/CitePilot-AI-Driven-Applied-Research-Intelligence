import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { postChat } from '../api/client'
import { useSearch } from '../api/hooks'
import { useLibrary } from '../api/library'
import { useCurrentSearch } from '../api/searchParams'
import { insightPapers } from '../charts/topicStats'
import { AiLabel } from '../components/AiLabel'
import { CitationList, CitedText } from '../components/CitedText'
import { NoSearchYet, SearchPicker } from '../components/SearchPicker'
import type { ChatReply, SearchResult } from '../types'

const MAX_PAPERS = 12
const STARTERS = [
  'Which methods do these papers use?',
  'Which paper has the strongest evidence?',
  'What could one field borrow from another here?',
  'What do these papers leave open?',
]

interface Turn {
  role: 'user' | 'assistant'
  content: string
  reply?: ChatReply
}

function Chat({ papers, sourceKey }: { papers: SearchResult[]; sourceKey: string }) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const ids = papers.map((p) => p.paper.id)
  const send = useMutation({
    mutationFn: (history: Turn[]) => postChat(ids, history.map(({ role, content }) => ({ role, content }))),
    onSuccess: (reply) => {
      setTurns((t) => [...t, { role: 'assistant', content: reply.text, reply }])
      requestAnimationFrame(() => bottom.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }))
    },
  })

  const ask = (text: string) => {
    const q = text.trim()
    if (!q || send.isPending) return
    const next = [...turns, { role: 'user' as const, content: q }]
    setTurns(next)
    setDraft('')
    send.mutate(next)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(draft)
  }

  return (
    <div key={sourceKey} className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex min-h-[420px] flex-col rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-2">
          <p className="text-sm text-gray-600">Answers come only from the {papers.length} papers listed here.</p>
          <AiLabel />
        </div>
        <ol aria-label="Conversation" className="flex-1 space-y-4 overflow-y-auto p-4">
          {turns.length === 0 && (
            <li className="text-sm text-gray-500">
              <p>Ask anything about these papers. Try:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </li>
          )}
          {turns.map((t, i) =>
            t.role === 'user' ? (
              <li key={i} className="ml-auto max-w-[85%] rounded-2xl bg-brand-600 px-3 py-2 text-sm text-white">
                {t.content}
              </li>
            ) : (
              <li key={i} className="max-w-[95%] rounded-2xl border border-violet-200 bg-violet-50/40 px-3 py-2">
                <div className="space-y-2 text-sm leading-relaxed text-gray-800">
                  <CitedText text={t.content} citations={t.reply?.citations ?? []} />
                </div>
                {t.reply && t.reply.citations.length > 0 && (
                  <div className="mt-2 border-t border-violet-200 pt-2">
                    <CitationList citations={t.reply.citations} />
                  </div>
                )}
              </li>
            ),
          )}
          {send.isPending && <li className="text-sm text-gray-500">Reading the papers…</li>}
          {send.isError && (
            <li className="text-sm text-red-700">
              {send.error.message}{' '}
              <button type="button" onClick={() => send.mutate(turns)} className="underline">
                Try again
              </button>
            </li>
          )}
        </ol>
        <div ref={bottom} />
        <form onSubmit={submit} className="flex gap-2 border-t border-gray-100 p-3">
          <input
            aria-label="Your question"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            placeholder="Ask a follow-up question"
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={send.isPending || !draft.trim()}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Ask
          </button>
          {turns.length > 0 && (
            <button type="button" onClick={() => setTurns([])} className="text-sm text-gray-500 hover:underline">
              New chat
            </button>
          )}
        </form>
      </div>
      <aside aria-label="Papers in this chat" className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
        <h2 className="font-semibold text-gray-900">Papers in this chat</h2>
        <ol className="mt-2 space-y-2">
          {papers.map((p, i) => (
            <li key={p.paper.id}>
              <span className="font-semibold text-violet-800">[{i + 1}]</span>{' '}
              <Link to={`/papers/${encodeURIComponent(p.paper.id)}`} className="text-gray-700 hover:underline">
                {p.paper.title}
              </Link>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}

export default function AssistantPage() {
  const [params, setParams] = useSearchParams()
  const library = useLibrary()
  const collection = library.find((c) => c.id === params.get('c'))
  const { search, fromHistory } = useCurrentSearch()
  const results = useSearch(collection ? { q: '' } : (search ?? { q: '' }))
  const papers = useMemo(() => {
    if (collection) return collection.papers.slice(0, MAX_PAPERS).map((p) => p.result)
    if (!results.data) return []
    const ids = insightPapers(results.data.results, MAX_PAPERS)
    return ids.map((id) => results.data.results.find((r) => r.paper.id === id)!).filter(Boolean)
  }, [collection, results.data])

  const sourcePicker = (
    <label className="text-sm text-gray-600">
      <span className="mb-1 block">Chat about</span>
      <select
        value={collection?.id ?? ''}
        onChange={(e) => setParams(e.target.value ? { c: e.target.value } : {}, { replace: true })}
        className="w-64 max-w-full rounded-md border border-gray-300 bg-white px-2 py-1.5"
      >
        <option value="">{search ? 'Search results' : 'Choose…'}</option>
        {library
          .filter((c) => c.papers.length)
          .map((c) => (
            <option key={c.id} value={c.id}>
              Library: {c.name} ({c.papers.length})
            </option>
          ))}
      </select>
    </label>
  )

  if (!collection && !search) {
    return (
      <>
        <NoSearchYet title="Research assistant" intro="Chat with the papers from a search or a Library collection." />
        {library.some((c) => c.papers.length) && <div className="-mt-8 text-center">{sourcePicker}</div>}
      </>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-brand-900">Research assistant</h1>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        {collection ? (
          <div>
            <p className="text-sm text-gray-500">Library collection</p>
            <p className="text-xl font-semibold text-gray-900">{collection.name}</p>
            {collection.papers.length > MAX_PAPERS && (
              <p className="text-xs text-gray-500">Using the {MAX_PAPERS} most recently saved papers.</p>
            )}
          </div>
        ) : (
          search && <SearchPicker page="/assistant" search={search} fromHistory={fromHistory} />
        )}
        {sourcePicker}
      </div>
      {!collection && results.isPending && <p className="mt-10 text-center text-gray-500">Searching four sources…</p>}
      {!collection && results.isError && (
        <p className="mt-10 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">The search failed: {results.error.message}</p>
      )}
      {papers.length > 0 && <Chat key={papers.map((p) => p.paper.id).join('|')} papers={papers} sourceKey={collection?.id ?? 'search'} />}
    </section>
  )
}
