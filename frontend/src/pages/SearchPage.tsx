import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router'

const EXAMPLES = [
  'How can vibration sensors detect early bone fractures?',
  'Material degradation in bridges',
  'Improving grip control in prosthetic hands',
]

export default function SearchPage() {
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

  return (
    <section className="mx-auto max-w-3xl py-16 text-center">
      <h1 className="text-4xl font-semibold text-brand-900">QuillVerge AI</h1>
      <p className="mt-2 text-gray-600">
        Find research across Mechanical, Civil, Electrical and Health Care.
      </p>
      <form onSubmit={onSubmit} className="mt-8 flex gap-2">
        <label htmlFor="q" className="sr-only">
          Research question
        </label>
        <input
          id="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask a research question"
          className="flex-1 rounded-md border border-gray-300 px-4 py-2 focus:border-brand-600 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-md bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700"
        >
          Search
        </button>
      </form>
      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => search(ex)}
            className="rounded-full border border-gray-300 bg-white px-3 py-1 text-gray-700 hover:border-brand-600"
          >
            {ex}
          </button>
        ))}
      </div>
    </section>
  )
}
