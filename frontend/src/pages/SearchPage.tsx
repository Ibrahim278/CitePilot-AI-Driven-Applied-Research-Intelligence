import { HistoryList } from '../components/HistoryList'
import { SearchForm } from '../components/SearchForm'
import { useHistory } from '../api/history'

export default function SearchPage() {
  const hasHistory = useHistory().length > 0
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold text-brand-900">Search research</h1>
      <p className="mt-2 text-gray-600">
        Ask in plain language. We search Mechanical, Civil, Electrical and Health Care at once.
      </p>
      <div className="mt-8">
        <SearchForm showFields />
      </div>
      {hasHistory && (
        <div className="mt-12 text-left">
          <h2 className="mb-3 text-sm font-medium text-gray-700">Recent searches</h2>
          <HistoryList limit={5} />
        </div>
      )}
    </section>
  )
}
