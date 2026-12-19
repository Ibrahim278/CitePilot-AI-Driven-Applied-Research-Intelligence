import { Link, useNavigate } from 'react-router'
import type { SearchParams } from '../api/client'
import { describeFilters, historyKey, resultsPath, useHistory } from '../api/history'
import { pagePath } from '../api/searchParams'
import { SearchForm } from './SearchForm'

/** Header for pages that work on one search: the question, a switcher and a link to its results. */
export function SearchPicker({ page, search, fromHistory }: { page: string; search: SearchParams; fromHistory: boolean }) {
  const history = useHistory()
  const navigate = useNavigate()
  const current = historyKey({ ...search, limit: undefined })
  const options = history.filter((e) => historyKey({ ...e.params, limit: undefined }) !== current)

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{fromHistory ? 'Your latest search' : 'For the search'}</p>
        <p className="text-xl font-semibold text-gray-900">{search.q}</p>
        <p className="text-xs text-gray-500">
          {describeFilters(search)} ·{' '}
          <Link to={resultsPath(search)} className="text-brand-700 hover:underline">
            See the papers
          </Link>
        </p>
      </div>
      {options.length > 0 && (
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Switch to another saved search</span>
          <select
            value=""
            onChange={(e) => {
              const entry = options.find((o) => o.key === e.target.value)
              if (entry) void navigate(pagePath(page, entry.params))
            }}
            className="w-72 max-w-full rounded-md border border-gray-300 bg-white px-2 py-1.5"
          >
            <option value="">Choose…</option>
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.params.q}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

/** Shown when there is no search yet. */
export function NoSearchYet({ title, intro }: { title: string; intro: string }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-brand-900">{title}</h1>
      <p className="mt-2 text-gray-600">{intro}</p>
      <p className="mt-1 text-sm text-gray-500">Search for a question first. This page then uses its results.</p>
      <div className="mt-6">
        <SearchForm />
      </div>
    </section>
  )
}
