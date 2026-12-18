import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { PlacePicker } from '@/components/PlacePicker';
import { Button, Card, ErrorState, Field, Input, PageHeader, Select, Spinner, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { todayISO } from '@/lib/domain';
import { journeySchema, type JourneyInput } from '@/lib/schemas';
import type { Journey, UserSummary } from '@/types';

function PhotoUrlsInput({ id, value, onChange, invalid }: { id: string; value: string[]; onChange: (v: string[]) => void; invalid: boolean }) {
  const [text, setText] = useState(value.join('\n'));
  return (
    <Textarea
      id={id}
      aria-invalid={invalid}
      placeholder={'https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg'}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

function JourneyForm({ defaultValues, onSubmit, pending, error, submitLabel }: {
  defaultValues: JourneyInput;
  onSubmit: (v: JourneyInput) => void;
  pending: boolean;
  error: unknown;
  submitLabel: string;
}) {
  const form = useForm<JourneyInput>({ resolver: zodResolver(journeySchema), defaultValues });
  const { errors } = form.formState;
  const photoError = Array.isArray(errors.photoUrls) ? errors.photoUrls.find(Boolean)?.message : errors.photoUrls?.message;
  return (
    <Card className="p-6">
      <form className="grid gap-5 md:grid-cols-2" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <div className="md:col-span-2">
          <Field id="j-title" label="Title" error={errors.title?.message}>
            <Input id="j-title" placeholder="e.g. Kerala Backwaters" aria-invalid={!!errors.title} {...form.register('title')} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field id="j-places" label="Places visited" error={errors.placeIds?.message}>
            <Controller
              control={form.control}
              name="placeIds"
              render={({ field }) => <PlacePicker id="j-places" value={field.value} onChange={field.onChange} invalid={!!errors.placeIds} />}
            />
          </Field>
        </div>
        <Field id="j-start" label="Start date" error={errors.startDate?.message}>
          <Input id="j-start" type="date" aria-invalid={!!errors.startDate} {...form.register('startDate')} />
        </Field>
        <Field id="j-end" label="End date" error={errors.endDate?.message}>
          <Input id="j-end" type="date" aria-invalid={!!errors.endDate} {...form.register('endDate')} />
        </Field>
        <div className="md:col-span-2">
          <Field id="j-story" label="Story" hint="What made this journey memorable?">
            <Textarea id="j-story" className="min-h-40" {...form.register('story')} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field id="j-photos" label="Photo URLs (one per line)" error={photoError} hint="Direct photo uploads arrive with the storage backend.">
            <Controller
              control={form.control}
              name="photoUrls"
              render={({ field }) => <PhotoUrlsInput id="j-photos" value={field.value} onChange={field.onChange} invalid={!!errors.photoUrls} />}
            />
          </Field>
        </div>
        <Field id="j-visibility" label="Who can see this journey?">
          <Select id="j-visibility" {...form.register('visibility')}>
            <option value="PUBLIC">Everyone</option>
            <option value="CONNECTIONS">Connections only</option>
            <option value="PRIVATE">Only me</option>
          </Select>
        </Field>
        {!!error && <p role="alert" className="text-sm text-red-600 md:col-span-2">{errorMessage(error)}</p>}
        <div className="md:col-span-2">
          <Button type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

const invalidatePortfolio = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: ['journeys'] });
  void queryClient.invalidateQueries({ queryKey: ['journey'] });
  void queryClient.invalidateQueries({ queryKey: ['stats'] });
  void queryClient.invalidateQueries({ queryKey: ['user'] });
};

export function NewJourneyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (body: JourneyInput) => api<Journey>('/journeys', { method: 'POST', body }),
    onSuccess: (j) => {
      invalidatePortfolio(queryClient);
      navigate(`/portfolio/journeys/${j.id}`);
    },
  });
  const today = todayISO();
  return (
    <>
      <PageHeader title="Add a past journey" subtitle="Record a trip you took before joining Wander Together." />
      <JourneyForm
        defaultValues={{ title: '', startDate: today, endDate: today, placeIds: [], story: '', photoUrls: [], visibility: 'PUBLIC' }}
        onSubmit={(v) => create.mutate(v)}
        pending={create.isPending}
        error={create.error}
        submitLabel="Add to portfolio"
      />
    </>
  );
}

export function useJourney(id: string) {
  return useQuery({
    queryKey: ['journey', id],
    queryFn: () => api<{ journey: Journey; owner: UserSummary; isOwner: boolean }>(`/journeys/${id}`),
  });
}

export function EditJourneyPage() {
  const { journeyId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isPending, error } = useJourney(journeyId);
  const update = useMutation({
    mutationFn: (body: JourneyInput) => api<Journey>(`/journeys/${journeyId}`, { method: 'PATCH', body }),
    onSuccess: () => {
      invalidatePortfolio(queryClient);
      navigate(`/portfolio/journeys/${journeyId}`);
    },
  });
  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  if (!data.isOwner) return <ErrorState error={new Error('You can only edit your own journeys.')} />;
  const { journey } = data;
  return (
    <>
      <PageHeader title="Edit journey" />
      <JourneyForm
        defaultValues={{
          title: journey.title,
          startDate: journey.startDate,
          endDate: journey.endDate,
          placeIds: journey.places.map((p) => p.id),
          story: journey.story,
          photoUrls: journey.photos.map((p) => p.url),
          visibility: journey.visibility,
        }}
        onSubmit={(v) => update.mutate(v)}
        pending={update.isPending}
        error={update.error}
        submitLabel="Save changes"
      />
    </>
  );
}

export { invalidatePortfolio };
