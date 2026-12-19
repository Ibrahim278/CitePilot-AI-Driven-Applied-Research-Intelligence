import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router'

const DEMO_QUESTIONS = [
  'How can vibration sensors detect early bone fractures?',
  'Material degradation in bridges',
  'Improving grip control in prosthetic hands',
]

interface Props {
  /** Larger input and button, for the landing page hero. */
  size?: 'md' | 'lg'
  showExamples?: boolean
}

export function SearchForm({ size = 'md', showExamples = true }: Props) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const search = (q: string) => {
    const trimmed = q.trim()
    if (trimmed) navigate(`/results?q=${encodeURIComponent(trimmed)}`)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    search(query)
  }

  const pad = size === 'lg' ? 'px-5 py-3 text-lg' : 'px-4 py-2'

  return (
    <div>
      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Research question
        </label>
        <input
          id="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask a research question"
          className={`min-w-0 flex-1 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none ${pad}`}
        />
        <button
          type="submit"
          className={`rounded-lg bg-brand-600 font-medium text-white shadow-sm hover:bg-brand-700 ${pad}`}
        >
          Search
        </button>
      </form>
      {showExamples && (
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
          {DEMO_QUESTIONS.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => search(ex)}
              className="rounded-full border border-gray-300 bg-white px-3 py-1 text-gray-700 hover:border-brand-600 hover:text-brand-700"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
