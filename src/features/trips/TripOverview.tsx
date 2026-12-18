import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapView } from '@/components/MapView';
import { Avatar, Badge, Button, Card, Field, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { labelize, timeAgo } from '@/lib/format';
import { useTripContext } from './TripLayout';

function JoinRequestPanel() {
  const { detail } = useTripContext();
  const { trip, myJoinRequest, members } = detail;
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const request = useMutation({
    mutationFn: () => api(`/trips/${trip.id}/join-requests`, { method: 'POST', body: { message } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trip', trip.id] }),
  });

  if (!trip.openToJoin) return <Card className="p-5 text-sm text-muted">This trip is not accepting new members.</Card>;
  if (myJoinRequest?.status === 'PENDING') {
    return (
      <Card className="p-5">
        <p className="font-medium">Request sent</p>
        <p className="text-sm text-muted">The organiser will review your request. You’ll be added to the trip if approved.</p>
      </Card>
    );
  }
  const full = members.length >= trip.maxMembers;
  return (
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Want to join this trip?</h2>
      {myJoinRequest?.status === 'DECLINED' && <p className="text-sm text-muted">Your previous request was declined.</p>}
      <Field id="join-message" label="Introduce yourself (optional)">
        <Textarea id="join-message" maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      {request.isError && <p role="alert" className="text-sm text-red-600">{errorMessage(request.error)}</p>}
      <Button onClick={() => request.mutate()} loading={request.isPending} disabled={full}>
        <UserPlus className="size-4" aria-hidden /> {full ? 'Trip is full' : 'Request to join'}
      </Button>
    </Card>
  );
}

function JoinRequestsReview() {
  const { detail } = useTripContext();
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'DECLINED' }) =>
      api(`/trips/${detail.trip.id}/join-requests/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trip', detail.trip.id] }),
  });
  if (detail.joinRequests.length === 0) return null;
  return (
    <Card className="p-5">
      <h2 className="mb-3 font-semibold">Join requests</h2>
      {decide.isError && <p role="alert" className="mb-2 text-sm text-red-600">{errorMessage(decide.error)}</p>}
      <ul className="space-y-3">
        {detail.joinRequests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start gap-3">
            <Avatar name={r.user.displayName} url={r.user.avatarUrl} />
            <div className="min-w-0 flex-1">
              <Link to={`/u/${r.user.username}`} className="font-medium hover:underline">
                {r.user.displayName}
              </Link>
              <p className="text-xs text-muted">{timeAgo(r.createdAt)}</p>
              {r.message && <p className="mt-1 text-sm">“{r.message}”</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => decide.mutate({ id: r.id, status: 'APPROVED' })} disabled={decide.isPending}>
                Approve
              </Button>
              <Button size="sm" variant="secondary" onClick={() => decide.mutate({ id: r.id, status: 'DECLINED' })} disabled={decide.isPending}>
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function TripOverview() {
  const { detail } = useTripContext();
  const { trip, myRole, members } = detail;
  const queryClient = useQueryClient();
  const complete = useMutation({
    mutationFn: () => api(`/trips/${trip.id}/complete`, { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trip', trip.id] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
    },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card className="p-5">
          <h2 className="mb-2 font-semibold">About this trip</h2>
          <p className="whitespace-pre-line text-sm text-muted">{trip.description || 'No description yet.'}</p>
        </Card>
        <div>
          <MapView
            label="Trip destinations map"
            points={trip.destinations.map((d) => ({ id: d.id, lat: d.lat, lng: d.lng, label: d.name }))}
          />
          <ul className="mt-2 flex flex-wrap gap-2 text-sm text-muted" aria-label="Destinations">
            {trip.destinations.map((d) => (
              <li key={d.id}>
                <Badge>
                  {d.name}, {d.country}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-6">
        {myRole === 'OWNER' && <JoinRequestsReview />}
        {!myRole && <JoinRequestPanel />}
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">
            Travellers <span className="text-sm font-normal text-muted">{members.length} / {trip.maxMembers}</span>
          </h2>
          <ul className="space-y-3">
            {members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3">
                <Avatar name={m.user.displayName} url={m.user.avatarUrl} size="sm" />
                <Link to={`/u/${m.user.username}`} className="flex-1 text-sm font-medium hover:underline">
                  {m.user.displayName}
                </Link>
                <Badge tone={m.role === 'OWNER' ? 'sunset' : 'neutral'}>{labelize(m.role)}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        {myRole === 'OWNER' && trip.status !== 'COMPLETED' && trip.status !== 'CANCELLED' && (
          <Card className="p-5">
            <h2 className="mb-1 font-semibold">Back home?</h2>
            <p className="mb-3 text-sm text-muted">Mark the trip complete to add it to every member’s travel portfolio.</p>
            {complete.isError && <p role="alert" className="mb-2 text-sm text-red-600">{errorMessage(complete.error)}</p>}
            <Button variant="accent" onClick={() => complete.mutate()} loading={complete.isPending}>
              <CheckCircle2 className="size-4" aria-hidden /> Mark as completed
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
