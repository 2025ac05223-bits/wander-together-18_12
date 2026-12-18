import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, MessageCircle, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { PublicProfile, Thread } from '@/types';

export function useConnectionActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['connections'] });
    void queryClient.invalidateQueries({ queryKey: ['discover'] });
    void queryClient.invalidateQueries({ queryKey: ['user'] });
  };
  return {
    request: useMutation({
      mutationFn: (v: { userId: string; message: string }) => api('/connections', { method: 'POST', body: v }),
      onSuccess: invalidate,
    }),
    respond: useMutation({
      mutationFn: (v: { id: string; status: 'ACCEPTED' | 'DECLINED' }) => api(`/connections/${v.id}`, { method: 'PATCH', body: { status: v.status } }),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api(`/connections/${id}`, { method: 'DELETE' }),
      onSuccess: invalidate,
    }),
    message: useMutation({
      mutationFn: (userId: string) => api<Thread>('/threads', { method: 'POST', body: { userId } }),
      onSuccess: (thread) => {
        void queryClient.invalidateQueries({ queryKey: ['threads'] });
        navigate(`/messages/${thread.id}`);
      },
    }),
  };
}

/** Relationship-aware primary action for a traveller (spec B-4, B-5). */
export function ConnectButton({ profile }: { profile: PublicProfile }) {
  const actions = useConnectionActions();
  const [composing, setComposing] = useState(false);
  const [note, setNote] = useState('');
  const error = actions.request.error ?? actions.respond.error ?? actions.remove.error ?? actions.message.error;

  let content;
  switch (profile.relation) {
    case 'SELF':
      return null;
    case 'CONNECTED':
      content = (
        <Button size="sm" onClick={() => actions.message.mutate(profile.id)} loading={actions.message.isPending}>
          <MessageCircle className="size-4" aria-hidden /> Message
        </Button>
      );
      break;
    case 'PENDING_IN':
      content = (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => actions.respond.mutate({ id: profile.connectionId!, status: 'ACCEPTED' })} loading={actions.respond.isPending}>
            <Check className="size-4" aria-hidden /> Accept request
          </Button>
          <Button size="sm" variant="secondary" onClick={() => actions.respond.mutate({ id: profile.connectionId!, status: 'DECLINED' })}>
            Decline
          </Button>
        </div>
      );
      break;
    case 'PENDING_OUT':
      content = (
        <Button size="sm" variant="secondary" onClick={() => actions.remove.mutate(profile.connectionId!)} loading={actions.remove.isPending}>
          Requested · Withdraw
        </Button>
      );
      break;
    default:
      content = composing ? (
        <form
          className="w-full space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            actions.request.mutate({ userId: profile.id, message: note });
          }}
        >
          <Textarea
            aria-label={`Message to ${profile.displayName}`}
            className="min-h-16"
            maxLength={300}
            placeholder="Say hi and mention where you're headed (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex gap-2">
            <Button size="sm" type="submit" loading={actions.request.isPending}>
              Send request
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setComposing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button size="sm" variant="accent" onClick={() => setComposing(true)}>
          <UserPlus className="size-4" aria-hidden /> Connect
        </Button>
      );
  }
  return (
    <div className="space-y-1">
      {content}
      {error && <p role="alert" className="text-xs text-red-600">{errorMessage(error)}</p>}
    </div>
  );
}
