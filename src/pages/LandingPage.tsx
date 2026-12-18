import { Compass, Globe2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, Cover } from '@/components/ui';

const features = [
  {
    icon: Users,
    title: 'Plan trips together',
    body: 'Invite friends, build a day-by-day itinerary on a shared map and keep everyone on the same page.',
  },
  {
    icon: Compass,
    title: 'Find your travel tribe',
    body: 'Meet travellers heading to the same place at the same time, with shared interests and travel style.',
  },
  {
    icon: Globe2,
    title: 'Keep every journey',
    body: 'A personal portfolio with a world map, timeline, photos and stats for everywhere you have been.',
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-16">
      <Cover seed="landing" className="rounded-3xl px-6 py-20 text-white sm:px-12">
        <div className="relative max-w-2xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-white/80">Wander Together</p>
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">Plan together. Travel together. Remember forever.</h1>
          <p className="mt-4 text-lg text-white/90">
            The social travel platform for planning trips with friends, meeting fellow travellers, and building a portfolio of every journey.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup" className="rounded-xl bg-white px-5 py-3 font-semibold text-ocean-700 shadow hover:bg-ocean-50">
              Start wandering
            </Link>
            <Link to="/login" className="rounded-xl border border-white/60 px-5 py-3 font-semibold text-white hover:bg-white/10">
              Try a demo account
            </Link>
          </div>
        </div>
      </Cover>

      <section aria-labelledby="features" className="space-y-6">
        <h2 id="features" className="text-center text-2xl font-bold">
          Everything your trips need, in one place
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <Card key={title} className="p-6">
              <div className="mb-4 inline-flex rounded-xl bg-ocean-50 p-3 text-ocean-600 dark:bg-ocean-900/40">
                <Icon className="size-6" aria-hidden />
              </div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{body}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
