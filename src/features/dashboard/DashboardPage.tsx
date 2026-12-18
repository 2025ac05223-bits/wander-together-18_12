import { useQuery } from '@tanstack/react-query';
import { Compass, Globe2, Plane, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Card, PageHeader, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateRange } from '@/lib/format';
import { placeById } from '@/lib/places';
import type { ConnectionsResponse, PortfolioStats, TravellerMatch } from '@/types';
import { useMyTrips } from '@/features/trips/TripsPage';
import { TripCard } from '@/features/trips/TripCard';

function SectionHeader({ title, to, cta }: { title: string; to: string; cta: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Link to={to} className="text-sm font-medium text-ocean-600 hover:underline">
        {cta}
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuth((s) => s.user)!;
  const trips = useMyTrips();
  const connections = useQuery({ queryKey: ['connections'], queryFn: () => api<ConnectionsResponse>('/connections') });
  const suggestions = useQuery({ queryKey: ['discover', 'travellers', {}], queryFn: () => api<TravellerMatch[]>('/discover/travellers') });
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => api<PortfolioStats>('/me/portfolio/stats') });

  const upcoming = trips.data?.filter((t) => t.status === 'PLANNING' || t.status === 'ONGOING').slice(0, 3) ?? [];
  const pending = connections.data?.incoming ?? [];
  const topMatches = suggestions.data?.filter((m) => m.profile.relation === 'NONE' && m.score > 0).slice(0, 3) ?? [];

  return (
    <>
      <PageHeader
        title={`Hi ${user.displayName.split(' ')[0]} 👋`}
        subtitle="Here’s what’s happening with your travels."
        actions={
          <Link to="/trips/new" className="inline-flex items-center gap-2 rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
            <Plus className="size-4" aria-hidden /> Plan a trip
          </Link>
        }
      />

      {pending.length > 0 && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 border-sunset-400 bg-sunset-100/40 p-4">
          <Users className="size-5 text-sunset-600" aria-hidden />
          <p className="flex-1 text-sm">
            <strong>{pending.length}</strong> traveller{pending.length > 1 ? 's want' : ' wants'} to connect with you.
          </p>
          <Link to="/connections" className="text-sm font-medium text-sunset-600 hover:underline">
            Review requests
          </Link>
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="upcoming">
          <SectionHeader title="Upcoming trips" to="/trips" cta="All trips" />
          {trips.isPending ? (
            <Skeleton className="h-64" />
          ) : upcoming.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-8 text-center">
              <Plane className="size-8 text-ocean-600" aria-hidden />
              <p className="font-medium">No upcoming trips</p>
              <Link to="/trips/new" className="text-sm font-medium text-ocean-600 hover:underline">
                Plan your next adventure
              </Link>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {upcoming.map((t) => (
                <TripCard key={t.id} trip={t} memberCount={t.memberCount} />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-8">
          <section aria-labelledby="matches">
            <SectionHeader title="Travellers for you" to="/discover" cta="Discover" />
            <Card className="divide-y divide-line">
              {suggestions.isPending && <Skeleton className="m-4 h-24" />}
              {!suggestions.isPending && topMatches.length === 0 && (
                <div className="flex items-center gap-2 p-4 text-sm text-muted">
                  <Compass className="size-4" aria-hidden /> Add upcoming plans in Settings to get matches.
                </div>
              )}
              {topMatches.map((m) => (
                <Link key={m.profile.id} to={`/u/${m.profile.username}`} className="flex items-center gap-3 p-4 hover:bg-raised">
                  <Avatar name={m.profile.displayName} url={m.profile.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.profile.displayName}</p>
                    <p className="truncate text-xs text-muted">
                      {m.overlappingPlans[0]
                        ? `Also in ${placeById(m.overlappingPlans[0].placeId)?.name} · ${formatDateRange(m.overlappingPlans[0].from, m.overlappingPlans[0].to)}`
                        : m.sharedInterests.length
                          ? `Likes ${m.sharedInterests.join(', ')}`
                          : m.profile.homeCity}
                    </p>
                  </div>
                </Link>
              ))}
            </Card>
          </section>

          <section aria-labelledby="portfolio-summary">
            <SectionHeader title="Your portfolio" to="/portfolio" cta="Open" />
            <Card className="grid grid-cols-3 divide-x divide-line text-center">
              {[
                { label: 'Journeys', value: stats.data?.journeys },
                { label: 'Countries', value: stats.data?.countries },
                { label: 'Days', value: stats.data?.totalDays },
              ].map((s) => (
                <div key={s.label} className="p-4">
                  <p className="text-2xl font-bold">{s.value ?? '–'}</p>
                  <p className="text-xs text-muted">{s.label}</p>
                </div>
              ))}
            </Card>
            <Link to="/portfolio/new" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-ocean-600 hover:underline">
              <Globe2 className="size-4" aria-hidden /> Add a past journey
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
