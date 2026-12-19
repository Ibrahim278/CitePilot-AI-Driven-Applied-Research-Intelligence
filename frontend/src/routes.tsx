import type { RouteObject } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import AboutPage from './pages/AboutPage'
import AnalyticsPage from './pages/AnalyticsPage'
import InsightsPage from './pages/InsightsPage'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'
import PaperPage from './pages/PaperPage'
import ResultsPage from './pages/ResultsPage'
import SearchPage from './pages/SearchPage'

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'results', element: <ResultsPage /> },
      { path: 'papers/:id', element: <PaperPage /> },
      { path: 'insights', element: <InsightsPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
