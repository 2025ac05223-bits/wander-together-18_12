import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Lock, MapPin, Pencil } from 'lucide-react';
import { Link, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { Avatar, Cover, ErrorState, Spinner, TabLinks } from '@/components/ui';
import { api } from '@/lib/api';
import { canEditTrip } from '@/lib/domain';
import { formatDateRange, labelize } from '@/lib/format';
import type { TripDetail } from '@/types';
import { TripStatusBadge } from './TripCard';

interface TripContext {
  detail: TripDetail;
}

export const useTripContext = () => useOutletContext<TripContext>();

export const useTripDetail = (tripId: string) =>
  useQuery({ queryKey: ['trip', tripId], queryFn: () => api<TripDetail>(`/trips/${tripId}`) });

export default function TripLayout() {
  const { tripId = '' } = useParams();
  const location = useLocation();
  const { data, isPending, error, refetch } = useTripDetail(tripId);

  if (isPending) return <Spinner label="Loading trip" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const { trip, myRole, members } = data;
  const base = `/trips/${trip.id}`;
  const isOverview = location.pathname === base || location.pathname === `${base}/`;

  return (
    <div>
      <Cover url={trip.coverImageUrl} seed={trip.id} className="mb-6 rounded-3xl">
        <div className="relative bg-linear-to-t from-black/60 to-transparent px-6 pb-6 pt-24 text-white">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <TripStatusBadge status={trip.status} />
            {myRole && <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">{labelize(myRole)}</span>}
            {trip.visibility === 'PRIVATE' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                <Lock className="size-3" aria-hidden /> Private
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">{trip.title}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" aria-hidden /> {trip.destinations.map((d) => d.name).join(' → ')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-4" aria-hidden /> {formatDateRange(trip.startDate, trip.endDate)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2" aria-label={`${members.length} members`}>
                {members.slice(0, 5).map((m) => (
                  <span key={m.userId} className="rounded-full ring-2 ring-white/80" title={m.user.displayName}>
                    <Avatar name={m.user.displayName} url={m.user.avatarUrl} size="sm" />
                  </span>
                ))}
              </div>
              {canEditTrip(myRole) && (
                <Link
                  to={`${base}/edit`}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 text-sm font-medium hover:bg-white/30"
                >
                  <Pencil className="size-4" aria-hidden /> Edit
                </Link>
              )}
            </div>
          </div>
        </div>
      </Cover>

      {myRole ? (
        <TabLinks
          tabs={[
            { to: base, label: 'Overview', end: true },
            { to: `${base}/itinerary`, label: 'Itinerary' },
            { to: `${base}/polls`, label: 'Polls' },
            { to: `${base}/expenses`, label: 'Expenses' },
            { to: `${base}/checklist`, label: 'Checklist' },
            { to: `${base}/chat`, label: 'Chat' },
            { to: `${base}/settings`, label: myRole === 'OWNER' ? 'Settings' : 'Members' },
          ]}
        />
      ) : null}

      {myRole || isOverview ? (
        <Outlet context={{ detail: data } satisfies TripContext} />
      ) : (
        <ErrorState error={new Error('Only trip members can see this section.')} />
      )}
    </div>
  );
}
