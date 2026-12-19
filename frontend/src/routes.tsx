import type { RouteObject } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import AboutPage from './pages/AboutPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AssistantPage from './pages/AssistantPage'
import ComparePage from './pages/ComparePage'
import HistoryPage from './pages/HistoryPage'
import InsightsPage from './pages/InsightsPage'
import LandingPage from './pages/LandingPage'
import LibraryPage from './pages/LibraryPage'
import NetworkPage from './pages/NetworkPage'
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
      { path: 'history', element: <HistoryPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'compare', element: <ComparePage /> },
      { path: 'insights', element: <InsightsPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'network', element: <NetworkPage /> },
      { path: 'assistant', element: <AssistantPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
