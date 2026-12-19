import { useParams } from 'react-router'
import { PagePlaceholder } from '../components/PagePlaceholder'

export default function PaperPage() {
  const { id = '' } = useParams()
  return (
    <PagePlaceholder
      title="Paper details"
      description={`Details for paper ${id} will appear here.`}
      features="F5, F11, F13, F16, F17: AI summary, metric tiles, citations-per-year chart, human and AI reviews."
    />
  )
}
