import { Outlet, Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

interface NavItemProps {
  to: string;
  label: string;
  icon: ReactNode;
  active: boolean;
}

function NavItem({ to, label, icon, active }: NavItemProps) {
  return (
    <Link
      to={to}
      className={`flex flex-col items-center gap-1 px-3 py-2 text-xs font-medium transition-colors ${
        active ? 'text-picoty-red' : 'text-picoty-gray-700 hover:text-picoty-red'
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}

interface AppLayoutProps {
  userName: string;
  onLogout: () => void;
}

export function AppLayout({ userName, onLogout }: AppLayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-svh flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-picoty-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-picoty-red rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">P</span>
          </div>
          <span className="font-semibold text-picoty-gray-900 hidden sm:block">ICPE Picoty</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-picoty-gray-700">{userName}</span>
          <button
            onClick={onLogout}
            className="text-sm text-picoty-gray-700 hover:text-picoty-red transition-colors"
          >
            Deconnexion
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 p-4 sm:p-6 max-w-5xl mx-auto w-full">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="bg-white border-t border-picoty-gray-100 flex justify-around py-1 sticky bottom-0 sm:hidden">
        <NavItem
          to="/"
          label="Accueil"
          active={location.pathname === '/'}
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1" />
            </svg>
          }
        />
        <NavItem
          to="/tests"
          label="Tests"
          active={location.pathname.startsWith('/tests')}
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          }
        />
        <NavItem
          to="/sites"
          label="Sites"
          active={location.pathname.startsWith('/sites')}
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
        />
      </nav>
    </div>
  );
}
