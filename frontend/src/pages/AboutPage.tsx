import { Link } from 'react-router'
import { useHealth } from '../api/hooks'
import { AiLabel } from '../components/AiLabel'
import { DisciplineBadge } from '../components/DisciplineBadge'
import { DISCIPLINES } from '../types'

const STEPS = [
  ['Ask', 'You type a research question in plain English and can pick fields.'],
  ['Expand', 'AI adds the words each field uses for the same idea, so a Civil paper on "structural health monitoring" is found for a question about "sensors".'],
  ['Search', 'OpenAlex, Semantic Scholar, arXiv and PubMed are searched at the same time. Duplicates are merged by DOI, arXiv ID or PubMed ID.'],
  ['Rank', 'Results are combined with reciprocal rank fusion, then re-ranked by meaning with a local embedding model (all-MiniLM-L6-v2).'],
  ['Explain', 'AI writes a cited answer, per-paper summaries and reviews, and cross-field insights, using only the papers that were found.'],
] as const

const SOURCES = [
  ['OpenAlex', 'https://openalex.org', 'Papers, citation counts, citations per year, reference counts, open-access status, field tags.'],
  ['Semantic Scholar', 'https://www.semanticscholar.org/product/api', 'Papers, citation counts, influential citation counts, reference counts.'],
  ['arXiv', 'https://info.arxiv.org/help/api/', 'Preprints in engineering and physics. No citation counts.'],
  ['PubMed', 'https://www.ncbi.nlm.nih.gov/books/NBK25501/', 'Health and life-science papers. No citation counts.'],
  ['Crossref and Europe PMC', 'https://www.crossref.org/documentation/retrieve-metadata/rest-api/', 'Published peer reviews linked to a paper, where they exist.'],
] as const

const METRICS = [
  ['Citations', 'How many works cite the paper. Taken from one source per paper: OpenAlex first, then Semantic Scholar. The source and fetch time are shown next to every count, and counts from different sources are never added together.'],
  ['Influential citations', "Semantic Scholar's count of citing papers that build on this one, not just mention it."],
  ['References', 'How many works the paper cites, from the same source as its citation count.'],
  ['Citations per year', "OpenAlex's yearly citation counts (about the last 10 years). The current year is partial."],
  ['Open access', 'Whether a free, legal copy exists, from OpenAlex. Shown as unknown when no source reports it.'],
  ['Fields', "Mechanical, Civil, Electrical or Health Care, from OpenAlex's field tags plus keyword rules on the title and abstract. A paper can have more than one."],
  ['Ratings', 'The average of 1 to 5 star ratings left by QuillVerge users. Human reviews are kept apart from AI reviews.'],
  ['Time saved', 'A rough estimate under each search: queries × databases × 3 minutes (our assumption) for searching, plus 35 seconds per title and abstract for screening (mean measured by Howard et al. 2020). It leaves out reading full papers.'],
  ['Analytics', 'Worked out in your browser from one search\'s results (up to 60 papers), so they describe those results, not the whole field.'],
] as const

function H2({ children }: { children: string }) {
  return <h2 className="mt-10 text-lg font-semibold text-gray-900">{children}</h2>
}

export default function AboutPage() {
  const health = useHealth()
  return (
    <section className="mx-auto max-w-3xl px-4 py-12 text-gray-700">
      <h1 className="text-2xl font-semibold text-brand-900">About QuillVerge AI</h1>
      <p className="mt-2 text-lg text-gray-600">Where research fields converge.</p>
      <p className="mt-4">
        QuillVerge helps students, engineers, clinicians and researchers find and judge research across four fields at
        once, and see where an idea from one field could help another.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {DISCIPLINES.map((d) => (
          <DisciplineBadge key={d} discipline={d} />
        ))}
      </div>

      <H2>How it works</H2>
      <ol className="mt-3 space-y-3">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
              {i + 1}
            </span>
            <p>
              <strong className="text-gray-900">{name}.</strong> {text}
            </p>
          </li>
        ))}
      </ol>

      <H2>Data sources</H2>
      <p className="mt-2 text-sm">
        Only official, free APIs are used, within their rate limits. Responses are cached for an hour to keep load low.
        Nothing is scraped.
      </p>
      <dl className="mt-3 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
        {SOURCES.map(([name, url, text]) => (
          <div key={name} className="grid gap-1 p-3 sm:grid-cols-[180px_1fr]">
            <dt className="font-medium text-gray-900">
              <a href={url} target="_blank" rel="noreferrer" className="hover:underline">
                {name}
              </a>
            </dt>
            <dd className="text-sm">{text}</dd>
          </div>
        ))}
      </dl>

      <H2>How each metric is calculated</H2>
      <dl className="mt-3 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
        {METRICS.map(([name, text]) => (
          <div key={name} className="grid gap-1 p-3 sm:grid-cols-[180px_1fr]">
            <dt className="font-medium text-gray-900">{name}</dt>
            <dd className="text-sm">{text}</dd>
          </div>
        ))}
      </dl>

      <H2>How AI content is labelled</H2>
      <div className="mt-3">
        <AiLabel model={health.data?.llm_model} />
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        <li>Every answer, summary, review, search-term list and insight made by AI carries this label and the model name.</li>
        <li>AI only sees the titles and abstracts of papers that were actually found. It never adds papers.</li>
        <li>
          Answers and insights cite papers as [1], [2]. Any number that does not match a found paper is removed, and
          text that cites nothing is not shown.
        </li>
        <li>AI reviews sit next to human reviews but are never mixed with them or counted in ratings.</li>
        <li>AI reads abstracts, not full papers, so always check the paper before relying on a claim.</li>
      </ul>

      <H2>Your data</H2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        <li>
          Your <Link to="/history" className="text-brand-700 hover:underline">search history</Link> stays in this
          browser. It is never sent to our server.
        </li>
        <li>Reviews and ratings you post are stored on the server and shown to everyone.</li>
        <li>Questions are sent to the paper sources and, for AI features, to the AI model provider.</li>
      </ul>

      <H2>Built with</H2>
      <p className="mt-2 text-sm">
        React, Vite, Tailwind CSS and Recharts on the front end; FastAPI and Python on the back end; fastembed for
        embeddings; {health.data?.llm_model ?? 'Claude'} for AI features. Built for the Pak Angels Hackathon, December
        2026. The first idea came from the open-source, MIT-licensed{' '}
        <a
          href="https://github.com/vaibhavv-labs/AI-Research-Agent"
          target="_blank"
          rel="noreferrer"
          className="text-brand-700 hover:underline"
        >
          AI Research Agent
        </a>{' '}
        by Vaibhav Bhoyate.
      </p>
    </section>
  )
}
