import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { PlacePicker } from '@/components/PlacePicker';
import { Button, Card, Field, Input, PageHeader, Select, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { todayISO } from '@/lib/domain';
import { tripSchema, type TripInput } from '@/lib/schemas';
import type { Trip } from '@/types';
import { useTripContext } from './TripLayout';

function TripForm({
  defaultValues,
  onSubmit,
  submitting,
  error,
  submitLabel,
  canChangeSettings,
}: {
  defaultValues: TripInput;
  onSubmit: (v: TripInput) => void;
  submitting: boolean;
  error: unknown;
  submitLabel: string;
  canChangeSettings: boolean;
}) {
  const form = useForm<TripInput>({ resolver: zodResolver(tripSchema), defaultValues });
  const { errors } = form.formState;
  const visibility = form.watch('visibility');

  return (
    <Card className="p-6">
      <form className="grid gap-5 md:grid-cols-2" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <div className="md:col-span-2">
          <Field id="title" label="Trip name" error={errors.title?.message}>
            <Input id="title" placeholder="e.g. Goa Monsoon Getaway" aria-invalid={!!errors.title} {...form.register('title')} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field id="destinations" label="Destinations" error={errors.destinationIds?.message}>
            <Controller
              control={form.control}
              name="destinationIds"
              render={({ field }) => (
                <PlacePicker id="destinations" value={field.value} onChange={field.onChange} invalid={!!errors.destinationIds} />
              )}
            />
          </Field>
        </div>
        <Field id="startDate" label="Start date" error={errors.startDate?.message}>
          <Input id="startDate" type="date" aria-invalid={!!errors.startDate} {...form.register('startDate')} />
        </Field>
        <Field id="endDate" label="End date" error={errors.endDate?.message}>
          <Input id="endDate" type="date" aria-invalid={!!errors.endDate} {...form.register('endDate')} />
        </Field>
        <div className="md:col-span-2">
          <Field id="description" label="Description" error={errors.description?.message}>
            <Textarea id="description" placeholder="What's the vibe? Who is it for?" {...form.register('description')} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field id="coverImageUrl" label="Cover image URL (optional)" error={errors.coverImageUrl?.message}>
            <Input id="coverImageUrl" type="url" placeholder="https://…" aria-invalid={!!errors.coverImageUrl} {...form.register('coverImageUrl')} />
          </Field>
        </div>

        <fieldset disabled={!canChangeSettings} className="grid gap-5 md:col-span-2 md:grid-cols-2 disabled:opacity-60">
          <legend className="mb-2 text-sm font-semibold">
            Visibility &amp; membership {!canChangeSettings && <span className="font-normal text-muted">(owner only)</span>}
          </legend>
          <Field id="visibility" label="Visibility" hint="Public trips can be found in Discover">
            <Select id="visibility" {...form.register('visibility')}>
              <option value="PRIVATE">Private – invite only</option>
              <option value="PUBLIC">Public – discoverable</option>
            </Select>
          </Field>
          <Field id="maxMembers" label="Maximum travellers" error={errors.maxMembers?.message}>
            <Input id="maxMembers" type="number" min={2} max={50} aria-invalid={!!errors.maxMembers} {...form.register('maxMembers', { valueAsNumber: true })} />
          </Field>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" className="size-4 accent-ocean-600" disabled={visibility !== 'PUBLIC'} {...form.register('openToJoin')} />
            Open to join requests from other travellers
          </label>
        </fieldset>

        {!!error && (
          <p role="alert" className="text-sm text-red-600 md:col-span-2">
            {errorMessage(error)}
          </p>
        )}
        <div className="md:col-span-2">
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function NewTripPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (body: TripInput) => api<Trip>('/trips', { method: 'POST', body }),
    onSuccess: (trip) => {
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigate(`/trips/${trip.id}/itinerary`);
    },
  });
  const today = todayISO();
  return (
    <>
      <PageHeader title="Plan a new trip" subtitle="You can invite people and build the itinerary next." />
      <TripForm
        defaultValues={{
          title: '',
          description: '',
          destinationIds: [],
          startDate: today,
          endDate: today,
          visibility: 'PRIVATE',
          openToJoin: false,
          maxMembers: 6,
          coverImageUrl: '',
        }}
        onSubmit={(v) => create.mutate(v)}
        submitting={create.isPending}
        error={create.error}
        submitLabel="Create trip"
        canChangeSettings
      />
    </>
  );
}

export function EditTripPage() {
  const { detail } = useTripContext();
  const { trip, myRole } = detail;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (body: TripInput) => api<Trip>(`/trips/${trip.id}`, { method: 'PATCH', body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trip', trip.id] });
      void queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigate(`/trips/${trip.id}`);
    },
  });
  if (myRole !== 'OWNER' && myRole !== 'EDITOR') return <p className="text-muted">Only owners and editors can edit trip details.</p>;
  return (
    <TripForm
      defaultValues={{
        title: trip.title,
        description: trip.description,
        destinationIds: trip.destinations.map((d) => d.id),
        startDate: trip.startDate,
        endDate: trip.endDate,
        visibility: trip.visibility,
        openToJoin: trip.openToJoin,
        maxMembers: trip.maxMembers,
        coverImageUrl: trip.coverImageUrl,
      }}
      onSubmit={(v) => update.mutate(v)}
      submitting={update.isPending}
      error={update.error}
      submitLabel="Save changes"
      canChangeSettings={myRole === 'OWNER'}
    />
  );
}
