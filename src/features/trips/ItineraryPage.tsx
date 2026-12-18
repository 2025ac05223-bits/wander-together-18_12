import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, BedDouble, ExternalLink, Mountain, Pencil, Plane, Plus, StickyNote, Trash2, Utensils } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { MapView } from '@/components/MapView';
import { Badge, Button, Card, ErrorState, Field, Input, Select, Skeleton, TabButtons, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { canEditTrip, formatMoney, tripDays } from '@/lib/domain';
import { formatDay, labelize } from '@/lib/format';
import { PLACES } from '@/lib/places';
import { itineraryItemSchema, type ItineraryItemInput } from '@/lib/schemas';
import { ITINERARY_TYPES, type ItineraryItem, type ItineraryType } from '@/types';
import { useTripContext } from './TripLayout';

const typeIcons: Record<ItineraryType, typeof Plane> = {
  ACTIVITY: Mountain,
  STAY: BedDouble,
  TRANSPORT: Plane,
  FOOD: Utensils,
  NOTE: StickyNote,
};

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'THB', 'IDR', 'AUD'];

function useIsDesktop() {
  const query = '(min-width: 1024px)';
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return matches;
}

const toFormValues = (item: ItineraryItem): ItineraryItemInput => ({
  day: item.day,
  type: item.type,
  title: item.title,
  startTime: item.startTime ?? '',
  placeId: item.place?.id ?? '',
  costAmount: item.cost ? String(item.cost.amount / 100) : '',
  currency: item.cost?.currency ?? 'INR',
  url: item.url ?? '',
  notes: item.notes,
});

function ItemForm({
  days,
  defaultValues,
  onCancel,
  onSubmit,
  pending,
  error,
}: {
  days: string[];
  defaultValues: ItineraryItemInput;
  onCancel: () => void;
  onSubmit: (v: ItineraryItemInput) => void;
  pending: boolean;
  error: unknown;
}) {
  const form = useForm<ItineraryItemInput>({ resolver: zodResolver(itineraryItemSchema), defaultValues });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid gap-3 rounded-xl border border-ocean-200 bg-ocean-50/50 p-4 sm:grid-cols-2 dark:bg-ocean-900/20"
    >
      <div className="sm:col-span-2">
        <Field id="item-title" label="Title" error={errors.title?.message}>
          <Input id="item-title" autoFocus aria-invalid={!!errors.title} {...form.register('title')} />
        </Field>
      </div>
      <Field id="item-type" label="Type">
        <Select id="item-type" {...form.register('type')}>
          {ITINERARY_TYPES.map((t) => (
            <option key={t} value={t}>
              {labelize(t)}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="item-day" label="Day">
        <Select id="item-day" {...form.register('day')}>
          {days.map((d) => (
            <option key={d} value={d}>
              {formatDay(d)}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="item-time" label="Start time (optional)">
        <Input id="item-time" type="time" {...form.register('startTime')} />
      </Field>
      <Field id="item-place" label="Location (optional)">
        <Select id="item-place" {...form.register('placeId')}>
          <option value="">No location</option>
          {PLACES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}, {p.country}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="item-cost" label="Cost (optional)" error={errors.costAmount?.message}>
        <div className="flex gap-2">
          <Input id="item-cost" inputMode="decimal" placeholder="0" aria-invalid={!!errors.costAmount} {...form.register('costAmount')} />
          <Select aria-label="Currency" className="w-28" {...form.register('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
      </Field>
      <Field id="item-url" label="Link (optional)" error={errors.url?.message}>
        <Input id="item-url" type="url" placeholder="https://…" aria-invalid={!!errors.url} {...form.register('url')} />
      </Field>
      <div className="sm:col-span-2">
        <Field id="item-notes" label="Notes">
          <Textarea id="item-notes" className="min-h-16" {...form.register('notes')} />
        </Field>
      </div>
      {!!error && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2">
          {errorMessage(error)}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" loading={pending}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

type Editing = { mode: 'add'; day: string } | { mode: 'edit'; item: ItineraryItem } | null;

export default function ItineraryPage() {
  const { detail } = useTripContext();
  const { trip, myRole } = detail;
  const editable = canEditTrip(myRole);
  const queryClient = useQueryClient();
  const isDesktop = useIsDesktop();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [editing, setEditing] = useState<Editing>(null);
  const key = ['itinerary', trip.id];

  // Polling approximates live collaboration until WebSockets land (spec A-11).
  const { data: items, isPending, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => api<ItineraryItem[]>(`/trips/${trip.id}/itinerary-items`),
    refetchInterval: 10_000,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: key });
  const save = useMutation({
    mutationFn: (v: { input: ItineraryItemInput; id?: string }) =>
      v.id
        ? api(`/trips/${trip.id}/itinerary-items/${v.id}`, { method: 'PATCH', body: v.input })
        : api(`/trips/${trip.id}/itinerary-items`, { method: 'POST', body: v.input }),
    onSuccess: () => {
      setEditing(null);
      void invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/trips/${trip.id}/itinerary-items/${id}`, { method: 'DELETE' }),
    onSettled: invalidate,
  });
  const reorder = useMutation({
    mutationFn: (v: { day: string; ids: string[] }) => api(`/trips/${trip.id}/itinerary-items/reorder`, { method: 'POST', body: v }),
    onMutate: async ({ day, ids }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ItineraryItem[]>(key);
      queryClient.setQueryData<ItineraryItem[]>(key, (old) =>
        old?.map((i) => (i.day === day ? { ...i, order: ids.indexOf(i.id) } : i)).sort((a, b) => a.day.localeCompare(b.day) || a.order - b.order),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(key, ctx?.previous),
    onSettled: invalidate,
  });

  const days = useMemo(() => tripDays(trip.startDate, trip.endDate), [trip.startDate, trip.endDate]);
  const byDay = useMemo(() => {
    const map = new Map<string, ItineraryItem[]>(days.map((d) => [d, []]));
    for (const item of items ?? []) map.get(item.day)?.push(item);
    return map;
  }, [days, items]);

  const totals = useMemo(() => {
    const sums = new Map<string, number>();
    for (const i of items ?? []) if (i.cost) sums.set(i.cost.currency, (sums.get(i.cost.currency) ?? 0) + i.cost.amount);
    return [...sums.entries()].map(([currency, amount]) => formatMoney({ amount, currency }));
  }, [items]);

  const points = (items ?? [])
    .filter((i) => i.place)
    .map((i) => ({ id: i.id, lat: i.place!.lat, lng: i.place!.lng, label: `${formatDay(i.day)} · ${i.title}`, tone: i.type === 'STAY' ? ('sunset' as const) : ('ocean' as const) }));

  const move = (day: string, index: number, delta: -1 | 1) => {
    const ids = (byDay.get(day) ?? []).map((i) => i.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate({ day, ids });
  };

  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const list = (
    <div className="space-y-6">
      {days.map((day, dayIndex) => {
        const dayItems = byDay.get(day) ?? [];
        return (
          <section key={day} aria-labelledby={`day-${day}`}>
            <div className="mb-2 flex items-center justify-between">
              <h2 id={`day-${day}`} className="font-semibold">
                Day {dayIndex + 1} <span className="font-normal text-muted">· {formatDay(day)}</span>
              </h2>
              {editable && !(editing?.mode === 'add' && editing.day === day) && (
                <Button size="sm" variant="ghost" onClick={() => setEditing({ mode: 'add', day })}>
                  <Plus className="size-4" aria-hidden /> Add
                </Button>
              )}
            </div>
            <ol className="space-y-2">
              {isPending && <Skeleton className="h-16" />}
              {!isPending && dayItems.length === 0 && editing?.mode !== 'add' && (
                <li className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Nothing planned yet.</li>
              )}
              {dayItems.map((item, index) => {
                if (editing?.mode === 'edit' && editing.item.id === item.id) {
                  return (
                    <li key={item.id}>
                      <ItemForm
                        days={days}
                        defaultValues={toFormValues(item)}
                        onCancel={() => setEditing(null)}
                        onSubmit={(input) => save.mutate({ input, id: item.id })}
                        pending={save.isPending}
                        error={save.error}
                      />
                    </li>
                  );
                }
                const Icon = typeIcons[item.type];
                return (
                  <li key={item.id}>
                    <Card className="flex gap-3 p-3">
                      <div className="mt-0.5 rounded-lg bg-ocean-50 p-2 text-ocean-600 dark:bg-ocean-900/40" title={labelize(item.type)}>
                        <Icon className="size-4" aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.startTime && <span className="text-xs font-semibold text-ocean-700 dark:text-ocean-200">{item.startTime}</span>}
                          <h3 className="font-medium">{item.title}</h3>
                          {item.cost && <Badge tone="sunset">{formatMoney(item.cost)}</Badge>}
                        </div>
                        {item.place && <p className="text-sm text-muted">{item.place.name}</p>}
                        {item.notes && <p className="mt-1 text-sm">{item.notes}</p>}
                        {item.url && (
                          <a href={item.url} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-1 text-sm text-ocean-600 hover:underline">
                            Link <ExternalLink className="size-3" aria-hidden />
                          </a>
                        )}
                      </div>
                      {editable && (
                        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-start">
                          <Button size="sm" variant="ghost" aria-label={`Move ${item.title} up`} disabled={index === 0} onClick={() => move(day, index, -1)}>
                            <ArrowUp className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Move ${item.title} down`}
                            disabled={index === dayItems.length - 1}
                            onClick={() => move(day, index, 1)}
                          >
                            <ArrowDown className="size-4" />
                          </Button>
                          <Button size="sm" variant="ghost" aria-label={`Edit ${item.title}`} onClick={() => setEditing({ mode: 'edit', item })}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => window.confirm(`Delete “${item.title}”?`) && remove.mutate(item.id)}
                          >
                            <Trash2 className="size-4 text-red-600" />
                          </Button>
                        </div>
                      )}
                    </Card>
                  </li>
                );
              })}
              {editing?.mode === 'add' && editing.day === day && (
                <li>
                  <ItemForm
                    days={days}
                    defaultValues={{ day, type: 'ACTIVITY', title: '', startTime: '', placeId: '', costAmount: '', currency: 'INR', url: '', notes: '' }}
                    onCancel={() => setEditing(null)}
                    onSubmit={(input) => save.mutate({ input })}
                    pending={save.isPending}
                    error={save.error}
                  />
                </li>
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );

  const map = <MapView label="Itinerary map" points={points} className="h-[28rem]" />;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {editable ? 'Everyone with edit access can add and rearrange plans.' : 'You have view-only access to this itinerary.'}
          {totals.length > 0 && <span className="ml-2 font-medium text-ink">Planned spend: {totals.join(' + ')}</span>}
        </p>
        {!isDesktop && (
          <TabButtons
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'List' },
              { value: 'map', label: 'Map' },
            ]}
          />
        )}
      </div>
      {(remove.isError || reorder.isError) && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {errorMessage(remove.error ?? reorder.error)}
        </p>
      )}
      {isDesktop ? (
        <div className="grid grid-cols-5 gap-6">
          <div className="col-span-3">{list}</div>
          <div className="col-span-2">
            <div className="sticky top-20">{map}</div>
          </div>
        </div>
      ) : view === 'list' ? (
        list
      ) : (
        map
      )}
    </div>
  );
}
