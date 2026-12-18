import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe2, Link2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapView } from '@/components/MapView';
import { Avatar, Badge, Button, Card, Cover, EmptyState, ErrorState, PageHeader, Skeleton, Spinner, TabButtons } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateRange, labelize } from '@/lib/format';
import type { Journey, PortfolioStats } from '@/types';
import { invalidatePortfolio, useJourney } from './JourneyForm';
import { JourneyTimeline, PortfolioMap, StatsGrid } from './PortfolioViews';

export function PortfolioPage() {
  const me = useAuth((s) => s.user)!;
  const [view, setView] = useState<'timeline' | 'map'>('timeline');
  const [copied, setCopied] = useState(false);
  const journeys = useQuery({ queryKey: ['journeys'], queryFn: () => api<Journey[]>('/journeys') });
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => api<PortfolioStats>('/me/portfolio/stats') });
  const publicUrl = `${window.location.origin}/u/${me.username}`;

  return (
    <>
      <PageHeader
        title="My travel portfolio"
        subtitle="Every journey, in one place. Completed trips are added automatically."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard?.writeText(publicUrl).catch(() => undefined);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              <Link2 className="size-4" aria-hidden /> {copied ? 'Link copied!' : 'Copy public link'}
            </Button>
            <Link to="/portfolio/new" className="inline-flex items-center gap-2 rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
              <Plus className="size-4" aria-hidden /> Add journey
            </Link>
          </>
        }
      />
      {stats.data ? <StatsGrid stats={stats.data} /> : <Skeleton className="h-28" />}
      <div className="mt-8">
        {journeys.error ? (
          <ErrorState error={journeys.error} onRetry={journeys.refetch} />
        ) : journeys.isPending ? (
          <Spinner />
        ) : journeys.data.length === 0 ? (
          <EmptyState
            icon={<Globe2 className="size-6" />}
            title="Your map is waiting"
            description="Add a past journey or complete a trip to start your portfolio."
            action={
              <Link to="/portfolio/new" className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
                Add your first journey
              </Link>
            }
          />
        ) : (
          <>
            <TabButtons
              value={view}
              onChange={setView}
              options={[
                { value: 'timeline', label: 'Timeline' },
                { value: 'map', label: 'World map' },
              ]}
            />
            {view === 'timeline' ? <JourneyTimeline journeys={journeys.data} /> : <PortfolioMap journeys={journeys.data} />}
          </>
        )}
      </div>
    </>
  );
}

export function JourneyDetailPage() {
  const { journeyId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isPending, error } = useJourney(journeyId);
  const remove = useMutation({
    mutationFn: () => api(`/journeys/${journeyId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['journey', journeyId] });
      invalidatePortfolio(queryClient);
      navigate('/portfolio');
    },
  });

  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const { journey, owner, isOwner } = data;

  return (
    <article className="space-y-6">
      <Cover url={journey.photos[0]?.url} seed={journey.id} className="rounded-3xl">
        <div className="relative bg-linear-to-t from-black/60 to-transparent px-6 pb-6 pt-32 text-white">
          <div className="mb-2 flex flex-wrap gap-2">
            {journey.tripId && <Badge tone="ocean">Group trip</Badge>}
            {journey.visibility !== 'PUBLIC' && <Badge>{labelize(journey.visibility)}</Badge>}
          </div>
          <h1 className="text-3xl font-bold">{journey.title}</h1>
          <p className="mt-1 text-white/90">
            {formatDateRange(journey.startDate, journey.endDate)} · {journey.places.map((p) => `${p.name}, ${p.country}`).join(' · ')}
          </p>
        </div>
      </Cover>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/u/${owner.username}`} className="flex items-center gap-2 text-sm font-medium hover:underline">
          <Avatar name={owner.displayName} url={owner.avatarUrl} size="sm" /> {owner.displayName}
        </Link>
        {isOwner && (
          <div className="flex gap-2">
            {journey.tripId && (
              <Link to={`/trips/${journey.tripId}`} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-raised">
                View trip
              </Link>
            )}
            <Link
              to={`/portfolio/journeys/${journey.id}/edit`}
              className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-raised"
            >
              <Pencil className="size-4" aria-hidden /> Edit
            </Link>
            <Button
              size="sm"
              variant="ghost"
              loading={remove.isPending}
              onClick={() =>
                window.confirm(journey.tripId ? 'Remove this trip from your portfolio? It will stay hidden.' : 'Delete this journey?') && remove.mutate()
              }
            >
              <Trash2 className="size-4 text-red-600" aria-hidden /> {journey.tripId ? 'Hide' : 'Delete'}
            </Button>
          </div>
        )}
      </div>
      {remove.isError && <p role="alert" className="text-sm text-red-600">{errorMessage(remove.error)}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-2 font-semibold">Story</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed">{journey.story || 'No story written yet.'}</p>
        </Card>
        <MapView label="Journey map" points={journey.places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.name }))} className="h-64" />
      </div>

      {journey.photos.length > 0 && (
        <section aria-labelledby="photos">
          <h2 id="photos" className="mb-3 font-semibold">
            Photos
          </h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {journey.photos.map((p) => (
              <li key={p.id}>
                <figure>
                  <img src={p.url} alt={p.caption || `Photo from ${journey.title}`} loading="lazy" className="aspect-[3/2] w-full rounded-xl bg-raised object-cover" />
                  {p.caption && <figcaption className="mt-1 text-xs text-muted">{p.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
