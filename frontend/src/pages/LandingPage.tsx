import { Link } from 'react-router'
import { Logo } from '../components/Logo'
import { SearchForm } from '../components/SearchForm'

const FIELDS = [
  {
    name: 'Mechanical',
    color: 'bg-mechanical',
    example: 'Fatigue, vibration, robotics and materials',
  },
  { name: 'Civil', color: 'bg-civil', example: 'Structures, bridges and infrastructure health' },
  { name: 'Electrical', color: 'bg-electrical', example: 'Sensors, signal processing and power' },
  { name: 'Health Care', color: 'bg-health', example: 'Diagnostics, prosthetics and clinical studies' },
]

const STEPS = [
  {
    title: 'Ask one question',
    text: 'Type a research question in plain language. QuillVerge expands it into the terms each field uses.',
  },
  {
    title: 'Search four fields at once',
    text: 'It queries OpenAlex, Semantic Scholar, arXiv and PubMed together and groups the papers by discipline.',
  },
  {
    title: 'Understand and judge',
    text: 'Read plain-language summaries, a cited answer, citation trends, and human and AI reviews side by side.',
  },
]

const FEATURES = [
  {
    title: 'Cross-field discovery',
    text: 'Find the bridge study that answers your prosthetics question, even when the two fields use different words.',
  },
  {
    title: 'Answers with real citations',
    text: 'Every claim links to a retrieved paper with a DOI, arXiv ID or PubMed ID. Nothing is invented.',
  },
  {
    title: 'Impact you can see',
    text: 'Citation counts and citations-per-year charts, each labelled with its source and when it was fetched.',
  },
  {
    title: 'Human and AI reviews',
    text: 'Star ratings and written reviews from people, next to a clearly labelled AI critique of each paper.',
  },
  {
    title: 'Insights between fields',
    text: 'See which methods could transfer from one discipline to another, and where the research gaps are.',
  },
  {
    title: 'Cite in one click',
    text: 'Export references in IEEE, APA, Vancouver or BibTeX format.',
  },
]

const SOURCES = ['OpenAlex', 'Semantic Scholar', 'arXiv', 'PubMed']

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-900 to-brand-700 px-4 pt-20 pb-24 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <Logo className="mx-auto h-16 w-16 drop-shadow-lg" />
          <p className="mt-6 text-sm font-medium tracking-widest text-brand-50/80 uppercase">
            QuillVerge AI: Applied Research Intelligence
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Where research fields converge
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-brand-50/90">
            Ask one question and find the answers hiding in other disciplines. QuillVerge searches
            Mechanical, Civil, Electrical and Health Care research together, explains it in plain
            language, and shows how much impact each paper has had.
          </p>
          <div className="mx-auto mt-10 max-w-2xl text-left [&_button[type=button]]:border-white/30 [&_button[type=button]]:bg-white/10 [&_button[type=button]]:text-white [&_button[type=button]:hover]:bg-white/20">
            <SearchForm size="lg" />
          </div>
        </div>
      </section>

      {/* Fields */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold text-brand-900">Four fields, one search</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FIELDS.map((f) => (
              <li key={f.name} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <span className={`block h-1.5 w-10 rounded-full ${f.color}`} aria-hidden="true" />
                <h3 className="mt-3 font-semibold text-gray-900">{f.name}</h3>
                <p className="mt-1 text-sm text-gray-600">{f.example}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white px-4 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold text-brand-900">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-gray-900">{s.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold text-brand-900">
            Built to help you judge research, not just find it
          </h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="rounded-xl border border-gray-200 bg-white p-6">
                <h3 className="font-semibold text-gray-900">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Trust */}
      <section className="bg-white px-4 py-14">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-xl font-semibold text-brand-900">Open data, clearly labelled</h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-3">
            {SOURCES.map((s) => (
              <li
                key={s}
                className="rounded-full border border-gray-200 bg-gray-50 px-4 py-1.5 text-sm font-medium text-gray-700"
              >
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-gray-600">
            Every metric shows where it came from and when. Summaries and AI reviews are always marked
            as AI-generated.{' '}
            <Link to="/about" className="font-medium text-brand-700 underline">
              How we calculate metrics
            </Link>
          </p>
        </div>
      </section>

      {/* Final call to action */}
      <section className="px-4 py-16 text-center">
        <h2 className="text-2xl font-semibold text-brand-900">Start with a question</h2>
        <p className="mt-2 text-gray-600">Try one of the examples, or ask your own.</p>
        <Link
          to="/search"
          className="mt-6 inline-block rounded-lg bg-brand-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-brand-700"
        >
          Start searching
        </Link>
      </section>
    </div>
  )
}
