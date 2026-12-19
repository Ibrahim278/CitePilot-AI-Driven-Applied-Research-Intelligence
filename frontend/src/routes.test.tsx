import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from './routes'
import type { SearchResponse, SearchResult } from './types'

const bridge: SearchResult = {
  score: 0.05,
  paper: {
    id: 'doi:10.1000/bridge',
    title: 'Fibre optic sensors for bridge monitoring',
    authors: [{ name: 'Ayesha Khan', affiliation: null }],
    year: 2020,
    venue: 'Engineering Structures',
    abstract: 'We monitor concrete bridges.',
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
}

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

function renderAt(path: string, fetchImpl?: (url: string) => Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL) =>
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
    url.includes('/search') ? json(response) : Promise.reject(new Error('offline')),
  )
  const civil = await screen.findByRole('region', { name: /Civil/ })
  expect(within(civil).getByText('Fibre optic sensors for bridge monitoring')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: /Electrical/ })).toBeInTheDocument()
  expect(within(civil).getByText('(OpenAlex)')).toBeInTheDocument()
  expect(screen.getByText('Semantic Scholar (unavailable)')).toBeInTheDocument()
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
    url.includes('/papers/') ? json(bridge) : Promise.reject(new Error('offline')),
  )
  expect(await screen.findByRole('heading', { name: bridge.paper.title })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'DOI 10.1000/bridge' })).toHaveAttribute(
    'href',
    'https://doi.org/10.1000/bridge',
  )
  expect(screen.getAllByText(/fetched/).length).toBeGreaterThan(0)
  expect(screen.getByText('Citations per year')).toBeInTheDocument()
  expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith('/papers/doi:10.1000/bridge'))).toBe(true)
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
