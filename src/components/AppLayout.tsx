import clsx from 'clsx';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, Globe2, Home, LogOut, MessageCircle, Moon, Plane, Settings, Sun, UserRound, Users } from 'lucide-react';
import { Suspense } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import type { ConnectionsResponse } from '@/types';
import { Avatar, Button, Spinner } from './ui';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/trips', label: 'Trips', icon: Plane },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/portfolio', label: 'Portfolio', icon: Globe2 },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-linear-to-br from-ocean-500 to-sunset-500 text-white">
        <Globe2 className="size-5" aria-hidden />
      </span>
      <span className="text-lg">
        Wander <span className="text-sunset-500">Together</span>
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Theme: ${preference}`}
      onClick={() => setPreference(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}

function UserMenu() {
  const user = useAuth((s) => s.user)!;
  const logout = useAuth((s) => s.logout);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data } = useQuery({ queryKey: ['connections'], queryFn: () => api<ConnectionsResponse>('/connections') });
  const pending = data?.incoming.length ?? 0;

  const item = 'flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-raised';
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-0.5" aria-label="Account menu">
        <span className="relative">
          <Avatar name={user.displayName} url={user.avatarUrl} size="sm" />
          {pending > 0 && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-surface bg-sunset-500" />}
        </span>
      </summary>
      <div
        className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-line bg-surface p-1 shadow-lg"
        onClick={(e) => {
          const details = e.currentTarget.closest('details');
          if (details) details.open = false;
        }}
      >
        <div className="px-3 py-2">
          <p className="text-sm font-semibold">{user.displayName}</p>
          <p className="text-xs text-muted">@{user.username}</p>
        </div>
        <hr className="my-1 border-line" />
        <Link className={item} to={`/u/${user.username}`}>
          <UserRound className="size-4" /> My public profile
        </Link>
        <Link className={item} to="/connections">
          <Users className="size-4" /> Connections
          {pending > 0 && <span className="ml-auto rounded-full bg-sunset-500 px-1.5 text-xs text-white">{pending}</span>}
        </Link>
        <Link className={item} to="/settings">
          <Settings className="size-4" /> Settings
        </Link>
        <button
          type="button"
          className={clsx(item, 'w-full text-left')}
          onClick={() => {
            logout();
            queryClient.clear();
            navigate('/');
          }}
        >
          <LogOut className="size-4" /> Log out
        </button>
      </div>
    </details>
  );
}

export function AppLayout() {
  const user = useAuth((s) => s.user);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Logo />
          {user && (
            <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Primary">
              {nav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-ocean-50 text-ocean-700 dark:bg-ocean-900/40 dark:text-ocean-200' : 'text-muted hover:text-ink',
                    )
                  }
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <UserMenu />
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-muted hover:text-ink">
                  Log in
                </Link>
                <Link to="/signup" className="rounded-lg bg-ocean-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-ocean-700">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main" className={clsx('mx-auto w-full max-w-6xl flex-1 px-4 py-8', user && 'pb-24 md:pb-8')}>
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface md:hidden" aria-label="Primary mobile">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-ocean-600' : 'text-muted')
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
