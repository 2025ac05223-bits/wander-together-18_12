import type { ComponentType, ReactNode } from 'react';
import { Navigate, Outlet, createBrowserRouter, isRouteErrorResponse, useLocation, useRouteError } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { ErrorState } from '@/components/ui';
import { useAuth } from '@/lib/auth';

function RequireAuth() {
  const token = useAuth((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const token = useAuth((s) => s.token);
  return token ? <Navigate to="/dashboard" replace /> : children;
}

function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error;
  return (
    <div className="mx-auto max-w-lg p-8">
      <ErrorState error={message instanceof Error ? message : new Error(String(message))} onRetry={() => window.location.reload()} />
    </div>
  );
}

const page = <T,>(loader: () => Promise<T>, pick: (m: T) => ComponentType) => async () => ({ Component: pick(await loader()) });

const trips = () => import('@/features/trips/TripForm');
const portfolio = () => import('@/features/portfolio/PortfolioPage');
const journeyForm = () => import('@/features/portfolio/JourneyForm');
const comingSoon = (feature: string, spec: string) =>
  page(
    () => import('@/features/trips/ComingSoon'),
    (m) =>
      function ComingSoonRoute() {
        return <m.default feature={feature} spec={spec} />;
      },
  );

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        lazy: page(
          () => import('@/pages/LandingPage'),
          (m) =>
            function Home() {
              const token = useAuth((s) => s.token);
              return token ? <Navigate to="/dashboard" replace /> : <m.default />;
            },
        ),
      },
      {
        path: 'login',
        lazy: page(
          () => import('@/features/auth/AuthPages'),
          (m) =>
            function Login() {
              return (
                <GuestOnly>
                  <m.LoginPage />
                </GuestOnly>
              );
            },
        ),
      },
      {
        path: 'signup',
        lazy: page(
          () => import('@/features/auth/AuthPages'),
          (m) =>
            function Signup() {
              return (
                <GuestOnly>
                  <m.SignupPage />
                </GuestOnly>
              );
            },
        ),
      },
      { path: 'u/:username', lazy: page(() => import('@/features/portfolio/UserProfilePage'), (m) => m.default) },
      {
        element: <RequireAuth />,
        children: [
          { path: 'dashboard', lazy: page(() => import('@/features/dashboard/DashboardPage'), (m) => m.default) },
          { path: 'trips', lazy: page(() => import('@/features/trips/TripsPage'), (m) => m.default) },
          { path: 'trips/new', lazy: page(trips, (m) => m.NewTripPage) },
          {
            path: 'trips/:tripId',
            lazy: page(() => import('@/features/trips/TripLayout'), (m) => m.default),
            children: [
              { index: true, lazy: page(() => import('@/features/trips/TripOverview'), (m) => m.default) },
              { path: 'edit', lazy: page(trips, (m) => m.EditTripPage) },
              { path: 'itinerary', lazy: page(() => import('@/features/trips/ItineraryPage'), (m) => m.default) },
              { path: 'polls', lazy: comingSoon('Polls', 'A-7') },
              { path: 'expenses', lazy: comingSoon('Shared expenses', 'A-8') },
              { path: 'checklist', lazy: comingSoon('Checklists', 'A-9') },
              { path: 'chat', lazy: comingSoon('Trip chat', 'A-10') },
              { path: 'settings', lazy: page(() => import('@/features/trips/TripSettingsPage'), (m) => m.default) },
            ],
          },
          { path: 'join/:inviteCode', lazy: page(() => import('@/features/trips/JoinInvitePage'), (m) => m.default) },
          { path: 'discover', lazy: page(() => import('@/features/discover/DiscoverPage'), (m) => m.default) },
          { path: 'connections', lazy: page(() => import('@/features/connections/ConnectionsPage'), (m) => m.default) },
          { path: 'messages', lazy: page(() => import('@/features/messages/MessagesPage'), (m) => m.default) },
          { path: 'messages/:threadId', lazy: page(() => import('@/features/messages/MessagesPage'), (m) => m.default) },
          { path: 'portfolio', lazy: page(portfolio, (m) => m.PortfolioPage) },
          { path: 'portfolio/new', lazy: page(journeyForm, (m) => m.NewJourneyPage) },
          { path: 'portfolio/journeys/:journeyId', lazy: page(portfolio, (m) => m.JourneyDetailPage) },
          { path: 'portfolio/journeys/:journeyId/edit', lazy: page(journeyForm, (m) => m.EditJourneyPage) },
          { path: 'settings', lazy: page(() => import('@/features/settings/SettingsPage'), (m) => m.default) },
        ],
      },
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage'), (m) => m.default) },
    ],
  },
]);
