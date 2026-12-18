import { useQuery } from '@tanstack/react-query';
import { Compass, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Select, Skeleton, TabButtons } from '@/components/ui';
import { api, qs } from '@/lib/api';
import { formatDateRange, labelize } from '@/lib/format';
import { PLACES, placeById } from '@/lib/places';
import type { PublicTrip, TravellerMatch } from '@/types';
import { ConnectButton } from '@/features/connections/ConnectButton';
import { TripCard } from '@/features/trips/TripCard';

const FILTER_KEYS = ['destination', 'from', 'to', 'interest', 'language', 'budget'] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

function TravellerCard({ match }: { match: TravellerMatch }) {
  const { profile, overlappingPlans, sharedInterests, score } = match;
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        <Avatar name={profile.displayName} url={profile.avatarUrl} />
        <div className="min-w-0 flex-1">
          <Link to={`/u/${profile.username}`} className="flex items-center gap-1 font-semibold hover:underline">
            {profile.displayName}
            {profile.emailVerified && profile.phoneVerified && <ShieldCheck className="size-4 text-ocean-600" aria-label="Verified" />}
          </Link>
          <p className="text-sm text-muted">
            {[profile.homeCity, profile.ageRange].filter(Boolean).join(' · ') || `@${profile.username}`}
          </p>
        </div>
        {score >= 10 && (
          <Badge tone="sunset">
            <Sparkles className="size-3" aria-hidden /> Great match
          </Badge>
        )}
      </div>
      {profile.bio && <p className="line-clamp-2 text-sm">{profile.bio}</p>}
      {overlappingPlans.length > 0 && (
        <ul className="space-y-1">
          {overlappingPlans.map((p) => (
            <li key={`${p.placeId}-${p.from}`} className="flex items-center gap-1.5 text-sm font-medium text-ocean-700 dark:text-ocean-200">
              <MapPin className="size-4" aria-hidden /> Also in {placeById(p.placeId)?.name} · {formatDateRange(p.from, p.to)}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-1">
        {profile.interests?.map((i) => (
          <Badge key={i} tone={sharedInterests.includes(i) ? 'ocean' : 'neutral'}>
            {i}
          </Badge>
        ))}
        {profile.travelStyle && <Badge>{labelize(profile.travelStyle.budget)} budget</Badge>}
      </div>
      <div className="mt-auto pt-2">
        <ConnectButton profile={profile} />
      </div>
    </Card>
  );
}

export default function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'trips' ? 'trips' : 'travellers';
  const filters: Filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? undefined]));

  const travellers = useQuery({
    queryKey: ['discover', 'travellers', filters],
    queryFn: () => api<TravellerMatch[]>(`/discover/travellers${qs(filters)}`),
    enabled: tab === 'travellers',
  });
  const trips = useQuery({
    queryKey: ['discover', 'trips', filters.destination, filters.from, filters.to],
    queryFn: () => api<PublicTrip[]>(`/discover/trips${qs({ destination: filters.destination, from: filters.from, to: filters.to })}`),
    enabled: tab === 'trips',
  });

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const active = tab === 'travellers' ? travellers : trips;

  return (
    <>
      <PageHeader title="Discover" subtitle="Find travellers heading your way, or join a trip that’s looking for people." />
      <TabButtons
        value={tab}
        onChange={(v) => setFilter('tab', v === 'trips' ? 'trips' : '')}
        options={[
          { value: 'travellers', label: 'Travellers' },
          { value: 'trips', label: 'Open trips' },
        ]}
      />

      <Card className="mb-6 p-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6" onSubmit={(e) => e.preventDefault()} aria-label="Filters">
          <Field id="f-destination" label="Destination">
            <Select id="f-destination" value={filters.destination ?? ''} onChange={(e) => setFilter('destination', e.target.value)}>
              <option value="">Anywhere</option>
              {PLACES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="f-from" label="From">
            <Input id="f-from" type="date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} />
          </Field>
          <Field id="f-to" label="To">
            <Input id="f-to" type="date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} />
          </Field>
          {tab === 'travellers' && (
            <>
              <Field id="f-interest" label="Interest">
                <Input id="f-interest" placeholder="e.g. hiking" value={filters.interest ?? ''} onChange={(e) => setFilter('interest', e.target.value)} />
              </Field>
              <Field id="f-language" label="Language">
                <Input id="f-language" placeholder="e.g. Spanish" value={filters.language ?? ''} onChange={(e) => setFilter('language', e.target.value)} />
              </Field>
              <Field id="f-budget" label="Budget">
                <Select id="f-budget" value={filters.budget ?? ''} onChange={(e) => setFilter('budget', e.target.value)}>
                  <option value="">Any</option>
                  <option value="BUDGET">Budget</option>
                  <option value="MID">Mid-range</option>
                  <option value="LUXURY">Luxury</option>
                </Select>
              </Field>
            </>
          )}
        </form>
        {FILTER_KEYS.some((k) => filters[k]) && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-2"
            onClick={() => setParams(tab === 'trips' ? { tab: 'trips' } : {}, { replace: true })}
          >
            Clear filters
          </Button>
        )}
      </Card>

      {active.error ? (
        <ErrorState error={active.error} onRetry={active.refetch} />
      ) : active.isPending ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : tab === 'travellers' ? (
        travellers.data?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {travellers.data.map((m) => (
              <TravellerCard key={m.profile.id} match={m} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Compass className="size-6" />} title="No travellers match those filters" description="Try widening your dates or removing a filter." />
        )
      ) : trips.data?.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trips.data.map((t) => (
            <TripCard
              key={t.id}
              trip={t}
              memberCount={t.memberCount}
              footer={
                <div className="flex items-center gap-2 text-sm">
                  <Avatar name={t.owner.displayName} size="sm" />
                  <span className="flex-1 text-muted">
                    Hosted by{' '}
                    <Link to={`/u/${t.owner.username}`} className="font-medium text-ink hover:underline">
                      {t.owner.displayName}
                    </Link>
                  </span>
                  <Link to={`/trips/${t.id}`} className="font-medium text-ocean-600 hover:underline">
                    View &amp; join
                  </Link>
                </div>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Compass className="size-6" />} title="No open trips match" description="Check back soon, or create a public trip of your own." />
      )}
    </>
  );
}
