import { useSearchParams } from 'react-router'
import { PagePlaceholder } from '../components/PagePlaceholder'

export default function ResultsPage() {
  const [params] = useSearchParams()
  const q = params.get('q')
  return (
    <PagePlaceholder
      title="Results"
      description={q ? `Results for "${q}" will appear here.` : 'Search for a question first.'}
      features="F1 to F6, F11, F12: papers grouped by discipline, AI answer with citations, sorting and filters."
    />
  )
}
