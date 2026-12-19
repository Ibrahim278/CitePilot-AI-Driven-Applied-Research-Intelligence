import { NavLink, Outlet } from 'react-router'
import { ApiStatus } from '../components/ApiStatus'

const NAV = [
  { to: '/', label: 'Search', end: true },
  { to: '/results', label: 'Results' },
  { to: '/insights', label: 'Insights' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/about', label: 'About' },
]

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <NavLink to="/" className="font-semibold text-brand-700">
            QuillVerge AI
          </NavLink>
          <ul className="flex gap-4 text-sm">
            {NAV.map(({ to, label, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    isActive ? 'font-medium text-brand-700' : 'text-gray-600 hover:text-gray-900'
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="ml-auto">
            <ApiStatus />
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4">
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        QuillVerge AI: Applied Research Intelligence. Where research fields converge.
      </footer>
    </div>
  )
}
