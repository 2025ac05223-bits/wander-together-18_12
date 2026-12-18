import { CalendarDays, MapPin, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card, Cover } from '@/components/ui';
import { formatDateRange, labelize } from '@/lib/format';
import type { Trip, TripStatus } from '@/types';

const statusTone: Record<TripStatus, 'ocean' | 'sunset' | 'green' | 'neutral'> = {
  PLANNING: 'ocean',
  ONGOING: 'sunset',
  COMPLETED: 'green',
  CANCELLED: 'neutral',
};

export function TripStatusBadge({ status }: { status: TripStatus }) {
  return <Badge tone={statusTone[status]}>{labelize(status)}</Badge>;
}

export function TripCard({ trip, memberCount, footer }: { trip: Trip; memberCount: number; footer?: ReactNode }) {
  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link to={`/trips/${trip.id}`} className="flex flex-1 flex-col">
        <Cover url={trip.coverImageUrl} seed={trip.id} className="h-32">
          <div className="absolute left-3 top-3">
            <TripStatusBadge status={trip.status} />
          </div>
        </Cover>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="font-semibold leading-snug">{trip.title}</h3>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="size-4 shrink-0" aria-hidden />
            {trip.destinations.map((d) => d.name).join(' · ')}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <CalendarDays className="size-4 shrink-0" aria-hidden />
            {formatDateRange(trip.startDate, trip.endDate)}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <Users className="size-4 shrink-0" aria-hidden />
            {memberCount} / {trip.maxMembers} travellers
          </p>
        </div>
      </Link>
      {footer && <div className="border-t border-line p-3">{footer}</div>}
    </Card>
  );
}
