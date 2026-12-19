import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from './routes'

function renderAt(path: string) {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

test('landing page shows the tagline and a working search', async () => {
  const router = renderAt('/')
  expect(screen.getByRole('heading', { name: 'Where research fields converge' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Material degradation in bridges' }))
  expect(
    await screen.findByText('Results for "Material degradation in bridges" will appear here.'),
  ).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/results')
})

test('search page submits to results', async () => {
  const router = renderAt('/search')
  fireEvent.change(screen.getByLabelText('Research question'), {
    target: { value: 'bridge fatigue' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(await screen.findByText('Results for "bridge fatigue" will appear here.')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?q=bridge%20fatigue')
})

test('paper page reads the id from the route', () => {
  renderAt('/papers/doi:10.1000%2Fxyz')
  expect(screen.getByText('Details for paper doi:10.1000/xyz will appear here.')).toBeInTheDocument()
})

test('unknown routes show not found', () => {
  renderAt('/nope')
  expect(screen.getByText('Page not found')).toBeInTheDocument()
})
