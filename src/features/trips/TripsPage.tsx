import { useQuery } from '@tanstack/react-query';
import { Plane, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader, Skeleton, TabButtons } from '@/components/ui';
import { api } from '@/lib/api';
import type { TripListItem } from '@/types';
import { TripCard } from './TripCard';

type Tab = 'upcoming' | 'ongoing' | 'past';

export const useMyTrips = () => useQuery({ queryKey: ['trips'], queryFn: () => api<TripListItem[]>('/trips') });

export default function TripsPage() {
  const [tab, setTab] = useState<Tab>('upcoming');
  const { data, isPending, error, refetch } = useMyTrips();

  const groups: Record<Tab, TripListItem[]> = {
    upcoming: data?.filter((t) => t.status === 'PLANNING') ?? [],
    ongoing: data?.filter((t) => t.status === 'ONGOING') ?? [],
    past: [...(data?.filter((t) => t.status === 'COMPLETED' || t.status === 'CANCELLED') ?? [])].reverse(),
  };

  return (
    <>
      <PageHeader
        title="My trips"
        subtitle="Everything you are planning, travelling on, or have completed."
        actions={
          <Link to="/trips/new" className="inline-flex items-center gap-2 rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
            <Plus className="size-4" aria-hidden /> New trip
          </Link>
        }
      />
      <TabButtons
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
          { value: 'ongoing', label: 'Ongoing', count: groups.ongoing.length },
          { value: 'past', label: 'Past', count: groups.past.length },
        ]}
      />
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isPending ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : groups[tab].length === 0 ? (
        <EmptyState
          icon={<Plane className="size-6" />}
          title={tab === 'past' ? 'No past trips yet' : tab === 'ongoing' ? 'Not travelling right now' : 'Plan your first trip'}
          description="Create a trip, invite friends, and build the itinerary together."
          action={
            <Link to="/trips/new" className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
              Create a trip
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {groups[tab].map((t) => (
            <TripCard key={t.id} trip={t} memberCount={t.memberCount} />
          ))}
        </div>
      )}
    </>
  );
}
