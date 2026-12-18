import clsx from 'clsx';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageCircle, Send, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar, Button, Card, EmptyState, ErrorState, Input, PageHeader, Spinner } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import type { Message, ThreadListItem } from '@/types';

function ThreadView({ thread }: { thread: ThreadListItem }) {
  const me = useAuth((s) => s.user)!;
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const key = ['messages', thread.id];
  // Polling stands in for Socket.IO until real-time messaging ships.
  const { data, isPending, error } = useQuery({
    queryKey: key,
    queryFn: () => api<Message[]>(`/threads/${thread.id}/messages`),
    refetchInterval: 4000,
  });
  const send = useMutation({
    mutationFn: (text: string) => api<Message>(`/threads/${thread.id}/messages`, { method: 'POST', body: { body: text } }),
    onSuccess: (msg) => {
      setBody('');
      queryClient.setQueryData<Message[]>(key, (old) => [...(old ?? []), msg]);
      void queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [data?.length]);

  const other = thread.others[0];
  const isNew = (data?.length ?? 0) < 3;

  return (
    <div className="flex h-[70vh] flex-col">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <Link to="/messages" className="md:hidden" aria-label="Back to conversations">
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={other?.displayName ?? '?'} url={other?.avatarUrl} size="sm" />
        <Link to={`/u/${other?.username}`} className="font-semibold hover:underline">
          {other?.displayName}
        </Link>
      </div>
      {isNew && (
        <div className="m-4 flex gap-2 rounded-xl bg-sunset-100 p-3 text-sm text-sunset-600 dark:bg-sunset-600/20 dark:text-sunset-400">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          <p>
            <strong>Meeting someone new?</strong> Meet in a public place, tell a friend your plans, and never send money to people you haven’t met.
          </p>
        </div>
      )}
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {isPending && <Spinner />}
        {error && <ErrorState error={error} />}
        {data?.map((m) => {
          const mine = m.senderId === me.id;
          return (
            <div key={m.id} className={clsx('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={clsx('max-w-[75%] rounded-2xl px-4 py-2 text-sm', mine ? 'bg-ocean-600 text-white' : 'bg-raised')}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={clsx('mt-1 text-[10px]', mine ? 'text-white/70' : 'text-muted')}>{timeAgo(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) send.mutate(body.trim());
        }}
      >
        <Input aria-label="Message" placeholder="Write a message…" maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
        <Button type="submit" loading={send.isPending} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </form>
      {send.isError && <p role="alert" className="px-3 pb-2 text-xs text-red-600">{errorMessage(send.error)}</p>}
    </div>
  );
}

export default function MessagesPage() {
  const { threadId } = useParams();
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['threads'], queryFn: () => api<ThreadListItem[]>('/threads'), refetchInterval: 10_000 });

  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const active = data.find((t) => t.id === threadId);

  if (data.length === 0) {
    return (
      <>
        <PageHeader title="Messages" />
        <EmptyState
          icon={<MessageCircle className="size-6" />}
          title="No conversations yet"
          description="Connect with a traveller to start chatting."
          action={
            <Link to="/connections" className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
              View connections
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Messages" />
      <Card className="grid overflow-hidden md:grid-cols-3">
        <nav aria-label="Conversations" className={clsx('border-line md:border-r', active && 'hidden md:block')}>
          <ul className="divide-y divide-line">
            {data.map((t) => {
              const other = t.others[0];
              return (
                <li key={t.id}>
                  <Link
                    to={`/messages/${t.id}`}
                    className={clsx('flex items-center gap-3 p-4 hover:bg-raised', t.id === threadId && 'bg-ocean-50 dark:bg-ocean-900/30')}
                    aria-current={t.id === threadId ? 'page' : undefined}
                  >
                    <Avatar name={other?.displayName ?? '?'} url={other?.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{other?.displayName}</p>
                      <p className="truncate text-xs text-muted">{t.lastMessage?.body ?? 'No messages yet'}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <section className={clsx('md:col-span-2', !active && 'hidden md:block')}>
          {active ? (
            <ThreadView key={active.id} thread={active} />
          ) : (
            <div className="grid h-[70vh] place-items-center text-sm text-muted">Select a conversation</div>
          )}
        </section>
      </Card>
    </>
  );
}
