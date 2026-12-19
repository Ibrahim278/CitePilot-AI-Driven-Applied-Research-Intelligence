import { NavLink, Outlet } from 'react-router'
import { ApiStatus } from '../components/ApiStatus'
import { Logo } from '../components/Logo'

const NAV = [
  { to: '/search', label: 'Search' },
  { to: '/results', label: 'Results' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/history', label: 'History' },
  { to: '/library', label: 'Library' },
  { to: '/compare', label: 'Compare' },
  { to: '/insights', label: 'Insights' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/network', label: 'Network' },
  { to: '/about', label: 'About' },
]

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:gap-6">
          <NavLink to="/" className="flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap text-brand-900">
            <Logo className="h-7 w-7" />
            <span className="hidden sm:inline">QuillVerge AI</span>
          </NavLink>
          <ul className="flex min-w-0 gap-4 overflow-x-auto text-sm whitespace-nowrap">
            {NAV.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    isActive ? 'font-medium text-brand-700' : 'text-gray-600 hover:text-gray-900'
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="ml-auto hidden shrink-0 md:block">
            <ApiStatus />
          </div>
        </nav>
      </header>
      <main className="w-full flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        QuillVerge AI: Applied Research Intelligence. Where research fields converge.
      </footer>
    </div>
  )
}
