import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button, Card, ErrorState, Spinner } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDateRange, labelize } from '@/lib/format';
import type { Trip, UserSummary } from '@/types';

interface InvitePreview {
  trip: Trip;
  owner: UserSummary;
  role: 'EDITOR' | 'VIEWER';
  valid: boolean;
  alreadyMember: boolean;
}

export default function JoinInvitePage() {
  const { inviteCode = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({
    queryKey: ['invite', inviteCode],
    queryFn: () => api<InvitePreview>(`/invites/${inviteCode}`),
    retry: false,
  });
  const accept = useMutation({
    mutationFn: () => api<{ tripId: string }>(`/invites/${inviteCode}/accept`, { method: 'POST' }),
    onSuccess: ({ tripId }) => {
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigate(`/trips/${tripId}/itinerary`);
    },
  });

  if (isPending) return <Spinner label="Checking invite" />;
  if (error) return <ErrorState error={error} />;
  if (data.alreadyMember) return <Navigate to={`/trips/${data.trip.id}`} replace />;

  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <p className="text-sm text-muted">{data.owner.displayName} invited you to</p>
      <h1 className="mt-1 text-2xl font-bold">{data.trip.title}</h1>
      <p className="mt-2 text-muted">
        {data.trip.destinations.map((d) => d.name).join(' → ')} · {formatDateRange(data.trip.startDate, data.trip.endDate)}
      </p>
      {data.valid ? (
        <>
          <p className="mt-4 text-sm">
            You’ll join as <strong>{labelize(data.role)}</strong>.
          </p>
          {accept.isError && <p role="alert" className="mt-2 text-sm text-red-600">{errorMessage(accept.error)}</p>}
          <Button className="mt-6" onClick={() => accept.mutate()} loading={accept.isPending}>
            Join trip
          </Button>
        </>
      ) : (
        <p className="mt-6 font-medium text-red-600">This invite has expired or been revoked. Ask the organiser for a new link.</p>
      )}
    </Card>
  );
}
