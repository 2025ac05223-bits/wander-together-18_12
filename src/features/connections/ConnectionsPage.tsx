import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Button, Card, EmptyState, ErrorState, PageHeader, Spinner, TabButtons } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import type { ConnectionWithUser, ConnectionsResponse } from '@/types';
import { useConnectionActions } from './ConnectButton';

type Tab = 'accepted' | 'incoming' | 'outgoing';

export default function ConnectionsPage() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['connections'], queryFn: () => api<ConnectionsResponse>('/connections') });
  const actions = useConnectionActions();
  const [tab, setTab] = useState<Tab | null>(null);
  const current: Tab = tab ?? (data?.incoming.length ? 'incoming' : 'accepted');
  const mutationError = actions.respond.error ?? actions.remove.error ?? actions.message.error;

  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const renderActions = (c: ConnectionWithUser) => {
    if (current === 'incoming')
      return (
        <>
          <Button size="sm" onClick={() => actions.respond.mutate({ id: c.id, status: 'ACCEPTED' })}>
            Accept
          </Button>
          <Button size="sm" variant="secondary" onClick={() => actions.respond.mutate({ id: c.id, status: 'DECLINED' })}>
            Decline
          </Button>
        </>
      );
    if (current === 'outgoing')
      return (
        <Button size="sm" variant="secondary" onClick={() => actions.remove.mutate(c.id)}>
          Withdraw
        </Button>
      );
    return (
      <>
        <Button size="sm" onClick={() => actions.message.mutate(c.other.id)}>
          Message
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => window.confirm(`Remove ${c.other.displayName} from your connections?`) && actions.remove.mutate(c.id)}
        >
          Remove
        </Button>
      </>
    );
  };

  const list = data[current];
  return (
    <>
      <PageHeader title="Connections" subtitle="Travellers you’re connected with can message you and invite you to trips." />
      <TabButtons
        value={current}
        onChange={setTab}
        options={[
          { value: 'accepted', label: 'Connected', count: data.accepted.length },
          { value: 'incoming', label: 'Requests', count: data.incoming.length },
          { value: 'outgoing', label: 'Sent', count: data.outgoing.length },
        ]}
      />
      {mutationError && <p role="alert" className="mb-3 text-sm text-red-600">{errorMessage(mutationError)}</p>}
      {list.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={current === 'incoming' ? 'No pending requests' : current === 'outgoing' ? 'No sent requests' : 'No connections yet'}
          description="Find travellers heading to the same places as you."
          action={
            <Link to="/discover" className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
              Discover travellers
            </Link>
          }
        />
      ) : (
        <Card className="divide-y divide-line">
          {list.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 p-4">
              <Avatar name={c.other.displayName} url={c.other.avatarUrl} />
              <div className="min-w-0 flex-1">
                <Link to={`/u/${c.other.username}`} className="font-medium hover:underline">
                  {c.other.displayName}
                </Link>
                <p className="text-xs text-muted">
                  @{c.other.username} · {timeAgo(c.createdAt)}
                </p>
                {c.message && current !== 'accepted' && <p className="mt-1 text-sm">“{c.message}”</p>}
              </div>
              <div className="flex gap-2">{renderActions(c)}</div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
