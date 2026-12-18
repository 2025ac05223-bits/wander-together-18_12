import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Link2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Badge, Button, Card, Field, Select } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { labelize } from '@/lib/format';
import type { TripInvite } from '@/types';
import { useTripContext } from './TripLayout';

function InvitePanel() {
  const { detail } = useTripContext();
  const tripId = detail.trip.id;
  const queryClient = useQueryClient();
  const [role, setRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [days, setDays] = useState(7);
  const [copied, setCopied] = useState<string | null>(null);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['trip', tripId] });
  const create = useMutation({
    mutationFn: () => api<TripInvite>(`/trips/${tripId}/invites`, { method: 'POST', body: { role, expiresInDays: days } }),
    onSuccess: invalidate,
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api(`/trips/${tripId}/invites/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
  const link = (code: string) => `${window.location.origin}/join/${code}`;
  const copy = async (code: string) => {
    await navigator.clipboard?.writeText(link(code)).catch(() => undefined);
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <Card className="p-5">
      <h2 className="mb-1 font-semibold">Invite links</h2>
      <p className="mb-4 text-sm text-muted">Share a link with friends. Links expire automatically and can be revoked any time.</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field id="invite-role" label="Role">
          <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as 'EDITOR' | 'VIEWER')}>
            <option value="EDITOR">Editor – can plan</option>
            <option value="VIEWER">Viewer – read only</option>
          </Select>
        </Field>
        <Field id="invite-expiry" label="Expires after">
          <Select id="invite-expiry" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[1, 3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d} day{d > 1 ? 's' : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Button onClick={() => create.mutate()} loading={create.isPending}>
          <Link2 className="size-4" aria-hidden /> Create link
        </Button>
      </div>
      {(create.isError || revoke.isError) && <p role="alert" className="mt-2 text-sm text-red-600">{errorMessage(create.error ?? revoke.error)}</p>}
      {detail.invites.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {detail.invites.map((inv) => {
            const expired = inv.expiresAt <= new Date().toISOString();
            return (
              <li key={inv.id} className="flex flex-wrap items-center gap-3 py-3">
                <code className="min-w-0 flex-1 truncate rounded bg-raised px-2 py-1 text-xs">{link(inv.code)}</code>
                <Badge>{labelize(inv.role)}</Badge>
                <span className="text-xs text-muted">{expired ? 'Expired' : `Expires ${new Date(inv.expiresAt).toLocaleDateString()}`}</span>
                <Button size="sm" variant="secondary" onClick={() => copy(inv.code)} disabled={expired}>
                  <Copy className="size-4" aria-hidden /> {copied === inv.code ? 'Copied!' : 'Copy'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => revoke.mutate(inv.id)}>
                  Revoke
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default function TripSettingsPage() {
  const { detail } = useTripContext();
  const { trip, myRole, members } = detail;
  const me = useAuth((s) => s.user)!;
  const isOwner = myRole === 'OWNER';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['trip', trip.id] });
    void queryClient.invalidateQueries({ queryKey: ['trips'] });
  };

  const changeRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => api(`/trips/${trip.id}/members/${userId}`, { method: 'PATCH', body: { role } }),
    onSuccess: invalidate,
  });
  const removeMember = useMutation({
    mutationFn: (userId: string) => api(`/trips/${trip.id}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: (_d, userId) => {
      if (userId === me.id) {
        void queryClient.invalidateQueries({ queryKey: ['trips'] });
        navigate('/trips');
      } else invalidate();
    },
  });
  const deleteTrip = useMutation({
    mutationFn: () => api(`/trips/${trip.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['trip', trip.id] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigate('/trips');
    },
  });
  const anyError = changeRole.error ?? removeMember.error ?? deleteTrip.error;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Members</h2>
        {anyError && <p role="alert" className="mb-2 text-sm text-red-600">{errorMessage(anyError)}</p>}
        <ul className="divide-y divide-line">
          {members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={m.user.displayName} url={m.user.avatarUrl} size="sm" />
              <Link to={`/u/${m.user.username}`} className="min-w-0 flex-1 text-sm font-medium hover:underline">
                {m.user.displayName} {m.userId === me.id && <span className="text-muted">(you)</span>}
              </Link>
              {isOwner && m.role !== 'OWNER' ? (
                <>
                  <Select
                    aria-label={`Role for ${m.user.displayName}`}
                    className="w-32"
                    value={m.role}
                    onChange={(e) => changeRole.mutate({ userId: m.userId, role: e.target.value })}
                  >
                    <option value="EDITOR">Editor</option>
                    <option value="VIEWER">Viewer</option>
                  </Select>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove ${m.user.displayName}`}
                    onClick={() => window.confirm(`Remove ${m.user.displayName} from this trip?`) && removeMember.mutate(m.userId)}
                  >
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                </>
              ) : (
                <Badge tone={m.role === 'OWNER' ? 'sunset' : 'neutral'}>{labelize(m.role)}</Badge>
              )}
            </li>
          ))}
        </ul>
        {!isOwner && (
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => window.confirm('Leave this trip?') && removeMember.mutate(me.id)}
            loading={removeMember.isPending}
          >
            Leave trip
          </Button>
        )}
      </Card>

      {isOwner && (
        <div className="space-y-6">
          <InvitePanel />
          <Card className="border-red-200 p-5">
            <h2 className="mb-1 font-semibold text-red-700">Danger zone</h2>
            <p className="mb-3 text-sm text-muted">Deleting a trip removes its itinerary for everyone. Portfolio entries are kept.</p>
            <Button
              variant="danger"
              loading={deleteTrip.isPending}
              onClick={() => window.confirm(`Delete “${trip.title}” for everyone? This cannot be undone.`) && deleteTrip.mutate()}
            >
              Delete trip
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
