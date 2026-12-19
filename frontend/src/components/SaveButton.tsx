import { useState } from 'react'
import { collectionsWith, removePaper, savePaper, useLibrary } from '../api/library'
import type { SearchResult } from '../types'

/** Save a paper to one or more Library collections (F23). */
export function SaveButton({ result, compact = false }: { result: SearchResult; compact?: boolean }) {
  const collections = useLibrary()
  const [open, setOpen] = useState(false)
  const saved = collectionsWith(result.paper.id, collections)

  if (compact && collections.length === 1) {
    const id = collections[0].id
    const on = saved.includes(id)
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => (on ? removePaper(id, result.paper.id) : savePaper(id, result))}
        className={`text-xs ${on ? 'font-medium text-brand-700' : 'text-gray-500 hover:text-gray-800'}`}
      >
        {on ? '★ Saved' : '☆ Save'}
      </button>
    )
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={compact ? `text-xs ${saved.length ? 'font-medium text-brand-700' : 'text-gray-500 hover:text-gray-800'}` : 'rounded-md border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-50'}
      >
        {saved.length ? `★ Saved (${saved.length})` : '☆ Save to library'}
      </button>
      {open && (
        <fieldset className="absolute z-10 mt-1 w-60 rounded-lg border border-gray-200 bg-white p-2 text-sm shadow-lg">
          <legend className="sr-only">Collections</legend>
          {collections.map((c) => (
            <label key={c.id} className="flex items-center gap-2 rounded px-1 py-1 hover:bg-gray-50">
              <input
                type="checkbox"
                checked={saved.includes(c.id)}
                onChange={(e) => (e.target.checked ? savePaper(c.id, result) : removePaper(c.id, result.paper.id))}
              />
              <span className="truncate">{c.name}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
