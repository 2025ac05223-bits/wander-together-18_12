import { CalendarDays, Globe2, Images, MapPin, Mountain, Plane, Route } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MapView } from '@/components/MapView';
import { Badge, Card, Cover } from '@/components/ui';
import { formatDateRange, labelize } from '@/lib/format';
import type { Journey, PortfolioStats } from '@/types';

export function StatsGrid({ stats }: { stats: PortfolioStats }) {
  const items = [
    { label: 'Journeys', value: stats.journeys, icon: Plane },
    { label: 'Countries', value: stats.countries, icon: Globe2 },
    { label: 'Cities', value: stats.cities, icon: MapPin },
    { label: 'Continents', value: stats.continents, icon: Mountain },
    { label: 'Days on the road', value: stats.totalDays, icon: CalendarDays },
    { label: 'Est. km travelled', value: stats.distanceKm.toLocaleString(), icon: Route },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="p-4">
          <Icon className="mb-2 size-5 text-ocean-600" aria-hidden />
          <dd className="text-2xl font-bold">{value}</dd>
          <dt className="text-xs text-muted">{label}</dt>
        </Card>
      ))}
    </dl>
  );
}

export function PortfolioMap({ journeys }: { journeys: Journey[] }) {
  const seen = new Set<string>();
  const points = journeys.flatMap((j) =>
    j.places
      .filter((p) => !seen.has(p.id) && seen.add(p.id))
      .map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: `${p.name}, ${p.country} — ${j.title}` })),
  );
  const countries = [...new Set(journeys.flatMap((j) => j.places.map((p) => p.country)))].sort();
  return (
    <div>
      <MapView label="Map of visited places" points={points} className="h-96" />
      {countries.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Visited countries">
          {countries.map((c) => (
            <li key={c}>
              <Badge tone="ocean">{c}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function JourneyTimeline({ journeys }: { journeys: Journey[] }) {
  const byYear = new Map<string, Journey[]>();
  for (const j of journeys) {
    const year = j.startDate.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), j]);
  }
  return (
    <div className="space-y-8">
      {[...byYear.entries()].map(([year, list]) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h3 id={`year-${year}`} className="mb-3 text-lg font-bold text-muted">
            {year}
          </h3>
          <ol className="relative space-y-4 border-l-2 border-ocean-200 pl-6 dark:border-ocean-900">
            {list.map((j) => (
              <li key={j.id} className="relative">
                <span className="absolute -left-[33px] top-4 size-4 rounded-full border-4 border-page bg-ocean-500" aria-hidden />
                <Link to={`/portfolio/journeys/${j.id}`}>
                  <Card className="flex overflow-hidden transition-shadow hover:shadow-md">
                    <Cover url={j.photos[0]?.url} seed={j.id} className="hidden w-40 shrink-0 sm:block" />
                    <div className="flex-1 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold">{j.title}</h4>
                        {j.tripId && <Badge tone="ocean">Group trip</Badge>}
                        {j.visibility !== 'PUBLIC' && <Badge>{labelize(j.visibility)}</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {formatDateRange(j.startDate, j.endDate)} · {j.places.map((p) => p.name).join(', ')}
                      </p>
                      {j.story && <p className="mt-2 line-clamp-2 text-sm">{j.story}</p>}
                      {j.photos.length > 0 && (
                        <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted">
                          <Images className="size-3" aria-hidden /> {j.photos.length} photo{j.photos.length > 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  </Card>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
