import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { saveSearch } from './api/history'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from './routes'
import type { AIReview, Answer, Insights, PaperSummary, ReviewSummary, SearchResponse, SearchResult } from './types'

const bridge: SearchResult = {
  score: 0.05,
  similarity: 0.8,
  paper: {
    id: 'doi:10.1000/bridge',
    title: 'Fibre optic sensors for bridge monitoring',
    authors: [{ name: 'Ayesha Khan', affiliation: null }],
    year: 2020,
    venue: 'Engineering Structures',
    abstract:
      'We monitor concrete bridges with distributed fibre optic sensors and compare them with strain gauges over three years of service.',
    url: null,
    doi: '10.1000/bridge',
    arxiv_id: null,
    pubmed_id: null,
    disciplines: ['civil', 'electrical'],
    open_access: true,
    sources: ['openalex', 'arxiv'],
  },
  metrics: [
    {
      paper_id: 'doi:10.1000/bridge',
      source: 'openalex',
      fetched_at: '2026-12-19T15:00:00Z',
      citation_count: 42,
      influential_citation_count: null,
      reference_count: 30,
      citations_by_year: [
        { year: 2021, count: 5 },
        { year: 2022, count: 10 },
      ],
      normalized_impact: null,
      citing_disciplines: [],
    },
  ],
}

const response: SearchResponse = {
  query: 'bridge sensors',
  total: 1,
  results: [bridge],
  sources: [
    { source: 'openalex', ok: true, count: 1, error: null },
    { source: 'semantic_scholar', ok: false, count: 0, error: 'rate limited' },
  ],
  took_ms: 1200,
  expansion: {
    terms: { civil: ['structural health monitoring'], electrical: ['fibre Bragg grating'] },
    queries: ['fibre optic strain bridge'],
    model: 'claude-opus-5-5',
    ai_generated: true,
  },
  reranked: true,
}

const answer: Answer = {
  ai_generated: true,
  model: 'claude-opus-5-5',
  generated_at: '2026-12-19T16:00:00Z',
  question: 'bridge sensors',
  text: 'Fibre optic sensors track **strain** in bridges [1].\n\nThey detect:\n- corrosion [1]\n- cracking',
  citations: [{ number: 1, paper_id: 'doi:10.1000/bridge', title: bridge.paper.title, year: 2020 }],
}

const summary: PaperSummary = {
  ai_generated: true,
  model: 'claude-opus-5-5',
  generated_at: '2026-12-19T16:00:00Z',
  paper_id: 'doi:10.1000/bridge',
  objective: 'Monitor bridges.',
  method: 'Fibre optic sensors.',
  results: 'They worked.',
  limitations: 'Not stated in the abstract.',
  based_on: 'abstract',
}

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

function renderAt(path: string, fetchImpl?: (url: string) => Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) =>
    fetchImpl ? fetchImpl(String(input)) : Promise.reject(new Error('offline')),
  )
  vi.stubGlobal('fetch', fetchMock)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, fetchMock }
}

test('landing page shows the tagline and a working search', async () => {
  const { router } = renderAt('/')
  expect(screen.getByRole('heading', { name: 'Where research fields converge' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Material degradation in bridges' }))
  expect(await screen.findByRole('heading', { name: 'Material degradation in bridges' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/results')
})

test('search page submits the question and chosen fields', async () => {
  const { router } = renderAt('/search')
  fireEvent.change(screen.getByLabelText('Research question'), { target: { value: 'bridge fatigue' } })
  fireEvent.click(screen.getByRole('button', { name: /Civil/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(await screen.findByRole('heading', { name: 'bridge fatigue' })).toBeInTheDocument()
  expect(router.state.location.search).toBe('?q=bridge%20fatigue&disciplines=civil')
})

test('results page groups papers by field and labels the citation source', async () => {
  const { fetchMock } = renderAt('/results?q=bridge%20sensors&disciplines=civil', (url) =>
    url.includes('/search')
      ? json(response)
      : url.includes('/answer')
        ? json(answer)
        : Promise.reject(new Error('offline')),
  )
  const civil = await screen.findByRole('region', { name: /Civil/ })
  expect(within(civil).getByText('Fibre optic sensors for bridge monitoring')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: /Electrical/ })).toBeInTheDocument()
  expect(within(civil).getByText('(OpenAlex)')).toBeInTheDocument()
  expect(screen.getByText('Semantic Scholar (unavailable)')).toBeInTheDocument()
  // The AI answer is labelled, and its [1] links to the cited paper.
  const panel = await screen.findByRole('region', { name: 'AI answer' })
  expect(within(panel).getByText('AI-generated')).toBeInTheDocument()
  expect((await within(panel).findAllByRole('link', { name: '1' }))[0]).toHaveAttribute(
    'href',
    '/papers/doi%3A10.1000%2Fbridge',
  )
  expect(within(panel).getByText('strain').tagName).toBe('STRONG')
  expect(within(panel).getAllByRole('listitem').map((li) => li.textContent).slice(0, 2)).toEqual(['corrosion 1', 'cracking'])
  const answerCall = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/answer'))
  expect(answerCall).toBeDefined()
  expect(JSON.parse(String(answerCall![1]!.body))).toEqual({
    q: 'bridge sensors',
    paper_ids: ['doi:10.1000/bridge'],
  })
  expect(screen.getByText(/fibre Bragg grating/)).toBeInTheDocument()
  const searchUrl = fetchMock.mock.calls.map((c) => String(c[0])).find((u) => u.includes('/search'))
  expect(searchUrl).toContain('q=bridge+sensors')
  expect(searchUrl).toContain('disciplines=civil')
})

test('changing sort updates the URL and the request', async () => {
  const { router, fetchMock } = renderAt('/results?q=bridge', (url) =>
    url.includes('/search') ? json(response) : Promise.reject(new Error('offline')),
  )
  await screen.findAllByText('Fibre optic sensors for bridge monitoring')
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'citations' } })
  expect(router.state.location.search).toContain('sort=citations')
  await vi.waitFor(() =>
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes('sort=citations'))).toBe(true),
  )
})

test('paper page shows details, ids and per-source metrics', async () => {
  const { fetchMock } = renderAt('/papers/doi%3A10.1000%2Fbridge', (url) =>
    url.endsWith('/summary')
      ? json(summary)
      : url.endsWith('/public-reviews')
        ? json({ paper_id: bridge.paper.id, sources_checked: [], fetched_at: '', reviews: [] })
        : url.endsWith('/reviews')
        ? json({ paper_id: bridge.paper.id, average: null, count: 0, reviews: [] })
        : url.endsWith('/ai-review')
          ? json(aiReview)
          : url.includes('/papers/')
        ? json(bridge)
        : Promise.reject(new Error('offline')),
  )
  expect(await screen.findByRole('heading', { name: bridge.paper.title })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'DOI 10.1000/bridge' })).toHaveAttribute(
    'href',
    'https://doi.org/10.1000/bridge',
  )
  expect(screen.getAllByText(/fetched/).length).toBeGreaterThan(0)
  expect(screen.getByText('Citations per year')).toBeInTheDocument()
  const ai = await screen.findByRole('region', { name: 'AI summary' })
  expect(within(ai).getByText('AI-generated')).toBeInTheDocument()
  expect(await within(ai).findByText('Fibre optic sensors.')).toBeInTheDocument()
  expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/papers/doi:10.1000/bridge'))).toBe(true)
})

const aiReview: AIReview = {
  ai_generated: true,
  model: 'claude-opus-5-5',
  generated_at: '2026-12-19T16:00:00Z',
  paper_id: 'doi:10.1000/bridge',
  strengths: ['Three years of field data.'],
  weaknesses: ['One bridge only.'],
  limitations: ['No cost analysis.'],
  evidence: 'moderate',
  evidence_reason: 'Long monitoring, but a single site.',
  based_on: 'abstract',
}

test('paper page shows human reviews and the AI review apart, and posts a review', async () => {
  let reviews: ReviewSummary = { paper_id: bridge.paper.id, average: null, count: 0, reviews: [] }
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/reviews') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as { rating: number; text: string; reviewer: string | null }
      reviews = {
        paper_id: bridge.paper.id,
        average: body.rating,
        count: 1,
        reviews: [{ id: 1, paper_id: bridge.paper.id, created_at: '2026-12-19T16:00:00Z', ...body }],
      }
      return json(reviews, 201)
    }
    if (url.endsWith('/public-reviews'))
      return json({
        paper_id: bridge.paper.id,
        sources_checked: ['crossref', 'europe_pmc'],
        fetched_at: '2026-12-19T16:00:00Z',
        reviews: [
          {
            source: 'crossref',
            kind: 'review',
            title: 'Reviewer #1 (Public review): Fibre optic sensors',
            reviewers: ['Ana Ruiz'],
            date: '2026-07-10',
            url: 'https://doi.org/10.1000/bridge.sa1',
            doi: '10.1000/bridge.sa1',
            stage: 'pre-publication',
          },
        ],
      })
    if (url.endsWith('/reviews')) return json(reviews)
    if (url.endsWith('/ai-review')) return json(aiReview)
    if (url.endsWith('/summary')) return json(summary)
    if (url.includes('/papers/')) return json(bridge)
    return Promise.reject(new Error('offline'))
  })
  vi.stubGlobal('fetch', fetchMock)
  const router = createMemoryRouter(routes, { initialEntries: ['/papers/doi%3A10.1000%2Fbridge'] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  const ai = await screen.findByRole('region', { name: 'AI review' })
  expect(within(ai).getByText('AI-generated')).toBeInTheDocument()
  expect(await within(ai).findByText('One bridge only.')).toBeInTheDocument()
  expect(within(ai).getByText('Evidence: moderate')).toBeInTheDocument()

  const human = screen.getByRole('region', { name: 'Human reviews' })
  expect(within(human).queryByText('AI-generated')).not.toBeInTheDocument()
  expect(await within(human).findByText('No reader reviews yet')).toBeInTheDocument()
  expect(await within(human).findByRole('link', { name: 'Peer review' })).toHaveAttribute(
    'href',
    'https://doi.org/10.1000/bridge.sa1',
  )
  expect(within(human).getByText(/by Ana Ruiz · 2026-07-10 · via Crossref/)).toBeInTheDocument()
  expect(within(human).getByText('Reviewer #1 (Public review)')).toBeInTheDocument()
  const post = within(human).getByRole('button', { name: 'Post review' })
  expect(post).toBeDisabled()
  fireEvent.click(within(human).getByRole('radio', { name: '4 stars' }))
  fireEvent.change(within(human).getByLabelText('Your review'), { target: { value: 'Useful field data.' } })
  fireEvent.click(post)
  expect(await within(human).findByText('Useful field data.')).toBeInTheDocument()
  expect(within(human).getByText(/4\.0 from 1 review/)).toBeInTheDocument()
  const postCall = fetchMock.mock.calls.find((c) => c[1]?.method === 'POST')
  expect(JSON.parse(String(postCall![1]!.body))).toEqual({ rating: 4, text: 'Useful field data.', reviewer: null })
})

test('paper page shows not found', async () => {
  renderAt('/papers/doi%3A10.9%2Fnone', (url) =>
    url.includes('/papers/') ? json({ detail: 'nope' }, 404) : Promise.reject(new Error('offline')),
  )
  expect(await screen.findByRole('heading', { name: 'Paper not found' })).toBeInTheDocument()
})

test('unknown routes show not found', () => {
  renderAt('/nope')
  expect(screen.getByText('Page not found')).toBeInTheDocument()
})

const searchAndAnswer = (url: string) =>
  url.includes('/search') ? json(response) : url.includes('/answer') ? json(answer) : Promise.reject(new Error('offline'))

test('a past search reopens from history without calling the backend', async () => {
  const first = renderAt('/results?q=bridge%20sensors&disciplines=civil', searchAndAnswer)
  await screen.findByRole('region', { name: /Civil/ })
  expect(await screen.findByText(/track/)).toBeInTheDocument() // the AI answer arrived and was saved
  expect(first.fetchMock.mock.calls.some((c) => String(c[0]).includes('/answer'))).toBe(true)
  cleanup()

  // A new visit: the history page lists it, and opening it uses the saved copy.
  const { fetchMock } = renderAt('/history')
  const list = screen.getByRole('list', { name: 'Search history' })
  expect(within(list).getByText(/Civil · 1 paper/)).toBeInTheDocument()
  fireEvent.click(within(list).getByRole('link', { name: 'bridge sensors' }))
  expect(await screen.findByRole('heading', { name: 'bridge sensors' })).toBeInTheDocument()
  expect(screen.getAllByText('Fibre optic sensors for bridge monitoring').length).toBeGreaterThan(0)
  const panel = screen.getByRole('region', { name: 'AI answer' })
  expect(within(panel).getByText('strain')).toBeInTheDocument()
  expect(screen.getByText(/Saved to your/)).toBeInTheDocument()
  const called = () => fetchMock.mock.calls.map((c) => String(c[0]))
  expect(called().filter((u) => u.includes('/search') || u.includes('/answer'))).toEqual([])

  // "Search again" asks the backend for fresh results.
  fetchMock.mockImplementation((input: RequestInfo | URL) => searchAndAnswer(String(input)))
  fireEvent.click(screen.getByRole('button', { name: 'Search again for fresh results' }))
  await vi.waitFor(() => expect(called().some((u) => u.includes('/search'))).toBe(true))
})

test('history entries can be removed one by one or all at once', async () => {
  const p = { q: 'bridge sensors', limit: 60 }
  saveSearch(p, response)
  saveSearch({ ...p, q: 'prosthetic grip', disciplines: ['health_care'] }, response)
  renderAt('/search')
  const recent = screen.getByRole('list', { name: 'Search history' })
  expect(within(recent).getAllByRole('link').map((a) => a.textContent)).toEqual(['prosthetic grip', 'bridge sensors'])
  fireEvent.click(within(recent).getByRole('button', { name: 'Remove "prosthetic grip" from history' }))
  expect(within(recent).queryByText('prosthetic grip')).not.toBeInTheDocument()
  cleanup()

  renderAt('/history')
  fireEvent.click(screen.getByRole('button', { name: 'Clear history' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, clear' }))
  expect(screen.getByText(/No searches yet/)).toBeInTheDocument()
  expect(localStorage.getItem('quillverge.history.v1')).toContain('"entries":[]')
})

const fracture: SearchResult = {
  score: 0.04,
  similarity: 0.7,
  paper: {
    ...bridge.paper,
    id: 'pmid:123',
    title: 'Accelerometers track tibial fracture healing',
    authors: [{ name: 'Ayesha Khan', affiliation: null }, { name: 'Omar Ali', affiliation: null }],
    year: 2022,
    venue: 'Journal of Biomechanics',
    abstract:
      'We placed accelerometers on the tibia of 40 patients and measured resonance frequency as the fracture healed over twelve weeks.',
    doi: null,
    pubmed_id: '123',
    disciplines: ['health_care'],
    open_access: false,
    sources: ['pubmed'],
  },
  metrics: [],
}

const twoFields: SearchResponse = { ...response, total: 2, results: [bridge, fracture] }

const insights: Insights = {
  ai_generated: true,
  model: 'claude-opus-5-5',
  generated_at: '2026-12-19T17:00:00Z',
  question: 'bridge sensors',
  connections: [{ title: 'Vibration reveals damage', from_field: 'civil', to_field: 'health_care', text: 'Both read vibration [1][2].' }],
  methods: [{ title: 'Bone sensors for bridges', from_field: 'health_care', to_field: 'civil', text: 'Resonance tracking could help [2].' }],
  gaps: [],
  citations: [
    { number: 1, paper_id: bridge.paper.id, title: bridge.paper.title, year: 2020 },
    { number: 2, paper_id: fracture.paper.id, title: fracture.paper.title, year: 2022 },
  ],
}

test('insights page shows labelled, cited cross-field insights for the latest search', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  const { fetchMock } = renderAt('/insights', (url) => (url.endsWith('/insights') ? json(insights) : json({}, 404)))
  expect(await screen.findByText('Vibration reveals damage')).toBeInTheDocument()
  expect(screen.getByText('Your latest search')).toBeInTheDocument()
  expect(screen.getAllByText('AI-generated').length).toBeGreaterThan(0)
  const methods = screen.getByRole('region', { name: 'Transferable methods' })
  expect(within(methods).getByText('could help')).toBeInTheDocument()
  expect(within(methods).getByRole('link', { name: '2' })).toHaveAttribute('href', '/papers/pmid%3A123')
  expect(screen.getByRole('region', { name: 'Research gaps' })).toHaveTextContent('None found')
  // The papers that already carry two field tags are listed without AI.
  expect(within(screen.getByRole('region', { name: 'Papers that already span fields' })).getByText(bridge.paper.title)).toBeInTheDocument()
  const post = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/insights'))
  expect(JSON.parse(String(post?.[1]?.body))).toEqual({ q: 'bridge sensors', paper_ids: [bridge.paper.id, fracture.paper.id] })
  // Saved with the search, so reopening makes no new call.
  cleanup()
  const again = renderAt('/insights?q=bridge%20sensors')
  expect(await screen.findByText('Vibration reveals damage')).toBeInTheDocument()
  expect(again.fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/insights'), expect.anything())
})

test('analytics page summarises the results with sources', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  renderAt('/analytics?q=bridge%20sensors')
  expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeInTheDocument()
  expect(screen.getByText('2020 to 2022')).toBeInTheDocument()
  expect(screen.getByText('50%')).toBeInTheDocument() // one open, one closed
  const authors = screen.getByRole('region', { name: 'Top authors' })
  expect(within(authors).getByText('Ayesha Khan')).toBeInTheDocument()
  const cited = screen.getByRole('region', { name: 'Most-cited papers' })
  expect(within(cited).getByText('42')).toBeInTheDocument()
  expect(within(cited).getByText(/OpenAlex for 1/)).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Download PNG' }).length).toBe(2)
})

test('insights and analytics ask for a search when there is none', () => {
  renderAt('/insights')
  expect(screen.getByText(/Search for a question first/)).toBeInTheDocument()
  cleanup()
  renderAt('/analytics')
  expect(screen.getByText(/Search for a question first/)).toBeInTheDocument()
})

test('about page explains sources, metrics and AI labels', () => {
  renderAt('/about')
  expect(screen.getByRole('heading', { name: 'How each metric is calculated' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'OpenAlex' })).toHaveAttribute('href', 'https://openalex.org')
  expect(screen.getByText(/never added together/)).toBeInTheDocument()
})

test('paper page explains terms for another field and offers citations', async () => {
  const { fetchMock } = renderAt('/papers/doi%3A10.1000%2Fbridge', (url) =>
    url.includes('/terms?')
      ? json({
          ai_generated: true,
          model: 'claude-opus-5-5',
          generated_at: '2026-12-19T21:00:00Z',
          paper_id: bridge.paper.id,
          to_field: 'mechanical',
          terms: [{ term: 'strain gauges', meaning: 'Sensors that measure stretch.', equivalents: ['extensometer'], analogy: 'Like a load cell.' }],
          based_on: 'abstract',
        })
      : url.includes('/papers/') && !url.match(/\/(summary|reviews|ai-review|public-reviews)$/)
        ? json(bridge)
        : json({}, 404),
  )
  const box = await screen.findByRole('region', { name: 'Explain terms' })
  expect(within(box).getByRole('combobox')).toHaveValue('mechanical') // first field the paper is not in
  expect(fetchMock.mock.calls.some((c) => String(c[0]).includes('/terms'))).toBe(false) // only on request
  fireEvent.click(within(box).getByRole('button', { name: 'Explain' }))
  expect(await within(box).findByText('strain gauges')).toBeInTheDocument()
  expect(within(box).getByText(/Your field may call it: extensometer/)).toBeInTheDocument()
  expect(within(box).getByText('AI-generated')).toBeInTheDocument()
  const cite = screen.getByRole('region', { name: 'Cite this paper' })
  fireEvent.click(within(cite).getByRole('button', { name: 'BibTeX' }))
  expect(within(cite).getByLabelText('Formatted citation')).toHaveTextContent('@article{khan2020fibre')
})

test('papers can be saved to the library, noted, organised and exported', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  renderAt('/results?q=bridge%20sensors')
  const save = (await screen.findAllByRole('button', { name: '☆ Save' }))[0]
  fireEvent.click(save)
  expect(screen.getAllByRole('button', { name: '★ Saved' }).length).toBeGreaterThan(0)
  cleanup()

  renderAt('/library')
  expect(screen.getByRole('link', { name: bridge.paper.title })).toBeInTheDocument()
  const note = screen.getByLabelText(`Note on ${bridge.paper.title}`)
  fireEvent.change(note, { target: { value: 'Use for chapter 2' } })
  fireEvent.blur(note)
  expect(localStorage.getItem('quillverge.library.v1')).toContain('Use for chapter 2')
  const exportBox = screen.getByRole('region', { name: 'Export citations' })
  expect(within(exportBox).getByLabelText('Formatted citation')).toHaveTextContent('Khan, A. (2020)')

  fireEvent.change(screen.getByLabelText('New collection name'), { target: { value: 'Thesis' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  expect(screen.getByRole('heading', { name: 'Thesis' })).toBeInTheDocument()
  expect(screen.getByText(/No papers here yet/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  expect(within(screen.getByRole('list', { name: 'Collections' })).queryByText('Thesis')).not.toBeInTheDocument()
})

test('compare page shows metrics side by side, trends and a cited AI comparison', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  renderAt('/results?q=bridge%20sensors')
  await screen.findAllByRole('button', { name: '☆ Save' })
  // A paper in two fields shows up twice, so click whichever is still unsaved.
  while (screen.queryAllByRole('button', { name: '☆ Save' }).length) fireEvent.click(screen.getAllByRole('button', { name: '☆ Save' })[0])
  cleanup()

  renderAt('/library')
  fireEvent.click(screen.getByLabelText(`Pick "${bridge.paper.title}" to compare`))
  fireEvent.click(screen.getByLabelText(`Pick "${fracture.paper.title}" to compare`))
  const link = screen.getByRole('link', { name: 'Compare 2 papers' })
  const href = link.getAttribute('href') ?? ''
  cleanup()

  const comparison = {
    ai_generated: true,
    model: 'claude-opus-5-5',
    generated_at: '2026-12-19T21:00:00Z',
    text: 'One watches bridges [1]; the other watches bones [2].',
    citations: insights.citations,
  }
  const { fetchMock } = renderAt(href, (url) =>
    url.endsWith('/compare') ? json(comparison) : url.includes('pmid') ? json(fracture) : json(bridge),
  )
  expect(await screen.findByText(/the other watches bones/)).toBeInTheDocument()
  const table = screen.getByRole('table')
  expect(within(table).getByText('42')).toBeInTheDocument()
  expect(within(table).getByText('Not reported')).toBeInTheDocument() // the PubMed paper has no counts
  expect(within(screen.getByRole('region', { name: 'AI comparison' })).getByText('AI-generated')).toBeInTheDocument()
  const post = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/compare'))
  expect(JSON.parse(String(post?.[1]?.body))).toEqual({ paper_ids: [bridge.paper.id, fracture.paper.id] })
})

test('network page draws the papers and their OpenAlex links', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  const { fetchMock } = renderAt('/network?q=bridge%20sensors', (url) =>
    url.endsWith('/network')
      ? json({
          links: [{ source: fracture.paper.id, target: bridge.paper.id, kind: 'cites', weight: 1 }],
          resolved: [bridge.paper.id, fracture.paper.id],
          source: 'openalex',
          fetched_at: '2026-12-19T21:00:00Z',
        })
      : json({}, 404),
  )
  expect(await screen.findByText(/1 citation link and 0 shared-reference links among 2 papers/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: `${bridge.paper.title}, 2020` })).toBeInTheDocument()
  expect(screen.getByText(/OpenAlex knew 2 of the 2 papers/)).toBeInTheDocument()
  const post = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/network'))
  expect(JSON.parse(String(post?.[1]?.body)).paper_ids).toEqual([bridge.paper.id, fracture.paper.id])
})

test('assistant chats about a search with history and citations', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, twoFields)
  let n = 0
  const { fetchMock } = renderAt('/assistant', (url) => {
    if (!url.endsWith('/chat')) return json({}, 404)
    n += 1
    return json({
      ai_generated: true,
      model: 'claude-opus-5-5',
      generated_at: '2026-12-19T21:00:00Z',
      text: n === 1 ? 'Fibre optics and accelerometers [1][2].' : 'The accelerometer study is newer [2].',
      citations: n === 1 ? insights.citations : [insights.citations[1]],
      covered: true,
    })
  })
  expect(screen.getByRole('complementary', { name: 'Papers in this chat' })).toHaveTextContent(fracture.paper.title)
  fireEvent.click(screen.getByRole('button', { name: 'Which methods do these papers use?' }))
  expect(await screen.findByText(/Fibre optics and accelerometers/)).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'Which is newer?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
  expect(await screen.findByText(/is newer/)).toBeInTheDocument()
  const calls = fetchMock.mock.calls.filter((c) => String(c[0]).endsWith('/chat'))
  const body = JSON.parse(String(calls[1][1]?.body))
  expect(body.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user'])
  expect(body.paper_ids).toEqual([bridge.paper.id, fracture.paper.id])
})

test('results show a rough time-saved estimate with its assumptions', async () => {
  saveSearch({ q: 'bridge sensors', limit: 60 }, response)
  renderAt('/results?q=bridge%20sensors')
  // 2 queries × 1 database × 3 min + 1 record × 35 s
  expect(await screen.findByText('7 min')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Howard et al. 2020/ })).toHaveAttribute('href', 'https://doi.org/10.1016/j.envint.2020.105623')
})
