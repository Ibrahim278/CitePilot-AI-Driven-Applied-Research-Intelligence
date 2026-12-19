import { Link, useNavigate, useParams } from 'react-router'
import { usePaper } from '../api/hooks'
import { CitationsByYearChart } from '../charts/CitationsByYearChart'
import { AiSummary } from '../components/AiSummary'
import { CitePanel } from '../components/CitePanel'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { SaveButton } from '../components/SaveButton'
import { ReviewsSection } from '../components/ReviewsSection'
import { TermTranslator } from '../components/TermTranslator'
import { formatFetched, primaryMetrics, SOURCE_LABELS, type Paper, type PaperMetrics } from '../types'

function identifierLinks(paper: Paper): { label: string; href: string }[] {
  const links = []
  if (paper.doi) links.push({ label: `DOI ${paper.doi}`, href: `https://doi.org/${paper.doi}` })
  if (paper.arxiv_id) links.push({ label: `arXiv ${paper.arxiv_id}`, href: `https://arxiv.org/abs/${paper.arxiv_id}` })
  if (paper.pubmed_id)
    links.push({ label: `PubMed ${paper.pubmed_id}`, href: `https://pubmed.ncbi.nlm.nih.gov/${paper.pubmed_id}/` })
  return links
}

function Tile({ label, value }: { label: string; value: number | string | null }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-gray-900">
        {value === null ? <span className="text-gray-400">n/a</span> : value.toLocaleString()}
      </div>
    </div>
  )
}

/** Metric tiles for one source. Sources are shown separately, never mixed. */
function MetricsBlock({ m }: { m: PaperMetrics }) {
  return (
    <div>
      <p className="mb-2 text-xs text-gray-500">
        From <strong className="text-gray-700">{SOURCE_LABELS[m.source]}</strong>, fetched {formatFetched(m.fetched_at)}
      </p>
      <div className="grid grid-cols-3 gap-2">
        <Tile label="Citations" value={m.citation_count} />
        <Tile label="Influential citations" value={m.influential_citation_count} />
        <Tile label="References" value={m.reference_count} />
      </div>
    </div>
  )
}

export default function PaperPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data, isPending, isError, error } = usePaper(id)

  if (isPending) return <p className="mx-auto max-w-4xl px-4 py-16 text-gray-500">Loading paper {id}…</p>
  if (isError)
    return (
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h1 className="text-2xl font-semibold text-brand-900">Paper not found</h1>
        <p className="mt-2 text-gray-600">
          We could not load {id} ({error.message}).
        </p>
        <Link to="/search" className="mt-4 inline-block text-brand-700 underline">
          Back to search
        </Link>
      </section>
    )

  const { paper, metrics } = data
  const yearly = metrics.find((m) => m.citations_by_year.length > 0)
  const main = primaryMetrics(metrics)

  return (
    <article className="mx-auto max-w-4xl px-4 py-8">
      <button type="button" onClick={() => navigate(-1)} className="text-sm text-brand-700 hover:underline">
        ← Back to results
      </button>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {paper.disciplines.map((d) => (
          <DisciplineBadge key={d} discipline={d} />
        ))}
        {paper.open_access !== null && (
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
              paper.open_access
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-gray-300 bg-gray-50 text-gray-600'
            }`}
          >
            {paper.open_access ? 'Open access' : 'Not open access'}
          </span>
        )}
      </div>
      <h1 className="mt-3 text-2xl leading-snug font-semibold text-gray-900">{paper.title}</h1>
      <p className="mt-2 text-gray-700">
        {paper.authors.length > 0 ? paper.authors.map((a) => a.name).join(', ') : 'Unknown authors'}
      </p>
      <p className="mt-1 text-sm text-gray-500">
        {[paper.year, paper.venue].filter(Boolean).join(' · ')}
        {main && (
          <>
            {' · '}
            {main.citation_count?.toLocaleString()} citations ({SOURCE_LABELS[main.source]})
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <SaveButton result={data} />
        {identifierLinks(paper).map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="text-brand-700 underline">
            {l.label}
          </a>
        ))}
        {paper.url && !identifierLinks(paper).some((l) => l.href === paper.url) && (
          <a href={paper.url} target="_blank" rel="noreferrer" className="text-brand-700 underline">
            Publisher page
          </a>
        )}
      </div>

      <div className="mt-8">
        <AiSummary paperId={paper.id} hasAbstract={(paper.abstract?.length ?? 0) >= 100} />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">Abstract</h2>
        <p className="mt-2 leading-relaxed whitespace-pre-line text-gray-800">
          {paper.abstract ?? 'No abstract is available from the sources.'}
        </p>
      </section>

      <div className="mt-8">
        <TermTranslator
          paperId={paper.id}
          fields={paper.disciplines}
          hasAbstract={(paper.abstract?.length ?? 0) >= 100}
        />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">Citation metrics</h2>
        {metrics.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">
            No source reported citation metrics for this paper (arXiv and PubMed do not provide them).
          </p>
        ) : (
          <div className="mt-3 space-y-4">
            {metrics.map((m) => (
              <MetricsBlock key={m.source} m={m} />
            ))}
          </div>
        )}
      </section>

      {yearly && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900">Citations per year</h2>
          <p className="mb-2 text-xs text-gray-500">
            From {SOURCE_LABELS[yearly.source]}, fetched {formatFetched(yearly.fetched_at)}
          </p>
          <CitationsByYearChart data={yearly.citations_by_year} />
        </section>
      )}

      <section className="mt-8" aria-label="Cite this paper">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Cite this paper</h2>
        <CitePanel papers={[paper]} />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Reviews</h2>
        <ReviewsSection paperId={paper.id} hasAbstract={(paper.abstract?.length ?? 0) >= 100} />
      </section>

      <p className="mt-10 text-xs text-gray-400">
        Found in {paper.sources.map((s) => SOURCE_LABELS[s]).join(', ')}. QuillVerge id: {paper.id}
      </p>
    </article>
  )
}
