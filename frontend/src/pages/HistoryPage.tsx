import { HistoryList } from '../components/HistoryList'
import { MAX_ENTRIES } from '../api/history'

export default function HistoryPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-brand-900">Search history</h1>
      <p className="mt-2 text-sm text-gray-600">
        Your last {MAX_ENTRIES} searches, with their results and AI answers, are saved in this browser only. Open one to
        see it again instantly, without searching again.
      </p>
      <div className="mt-6">
        <HistoryList />
      </div>
    </section>
  )
}
