import { SearchForm } from '../components/SearchForm'

export default function SearchPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold text-brand-900">Search research</h1>
      <p className="mt-2 text-gray-600">
        Ask in plain language. We search Mechanical, Civil, Electrical and Health Care at once.
      </p>
      <div className="mt-8">
        <SearchForm showFields />
      </div>
    </section>
  )
}
