import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Avatar, Button, Card, Field, Input, PageHeader, Select, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { splitList } from '@/lib/format';
import { PLACES } from '@/lib/places';
import { profileSchema, type ProfileInput } from '@/lib/schemas';
import { useTheme, type ThemePreference } from '@/lib/theme';
import { PRIVACY_FIELDS, type PrivacyField, type User, type UserSummary } from '@/types';

const privacyLabels: Record<PrivacyField, string> = {
  bio: 'Bio',
  homeCity: 'Home city',
  languages: 'Languages',
  interests: 'Interests',
  travelStyle: 'Travel style',
  age: 'Age range',
  upcomingPlans: 'Upcoming plans',
  portfolio: 'Travel portfolio',
};

function ListInput({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [text, setText] = useState(value.join(', '));
  return (
    <Input
      id={id}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(splitList(e.target.value));
      }}
    />
  );
}

function ProfileForm({ user }: { user: User }) {
  const setUser = useAuth((s) => s.setUser);
  const queryClient = useQueryClient();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user.displayName,
      bio: user.bio,
      homeCity: user.homeCity,
      languages: user.languages,
      interests: user.interests,
      travelStyle: user.travelStyle,
      birthYear: user.birthYear,
      upcomingPlans: user.upcomingPlans,
      privacy: user.privacy,
    },
  });
  const plans = useFieldArray({ control: form.control, name: 'upcomingPlans' });
  const save = useMutation({
    mutationFn: (body: ProfileInput) => api<User>('/me', { method: 'PATCH', body }),
    onSuccess: (u) => {
      setUser(u);
      form.reset(form.getValues());
      void queryClient.invalidateQueries({ queryKey: ['discover'] });
      void queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
  const { errors, isDirty } = form.formState;

  return (
    <form className="space-y-6" noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))}>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Traveller profile</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="displayName" label="Display name" error={errors.displayName?.message}>
            <Input id="displayName" aria-invalid={!!errors.displayName} {...form.register('displayName')} />
          </Field>
          <Field id="homeCity" label="Home city">
            <Input id="homeCity" {...form.register('homeCity')} />
          </Field>
          <div className="md:col-span-2">
            <Field id="bio" label="Bio" error={errors.bio?.message}>
              <Textarea id="bio" maxLength={500} {...form.register('bio')} />
            </Field>
          </div>
          <Field id="languages" label="Languages" hint="Comma-separated">
            <Controller
              control={form.control}
              name="languages"
              render={({ field }) => <ListInput id="languages" value={field.value} onChange={field.onChange} placeholder="English, Hindi" />}
            />
          </Field>
          <Field id="interests" label="Interests" hint="Comma-separated">
            <Controller
              control={form.control}
              name="interests"
              render={({ field }) => <ListInput id="interests" value={field.value} onChange={field.onChange} placeholder="hiking, food, museums" />}
            />
          </Field>
          <Field id="budget" label="Budget">
            <Select id="budget" {...form.register('travelStyle.budget')}>
              <option value="BUDGET">Budget</option>
              <option value="MID">Mid-range</option>
              <option value="LUXURY">Luxury</option>
            </Select>
          </Field>
          <Field id="pace" label="Pace">
            <Select id="pace" {...form.register('travelStyle.pace')}>
              <option value="RELAXED">Relaxed</option>
              <option value="BALANCED">Balanced</option>
              <option value="PACKED">Packed</option>
            </Select>
          </Field>
          <Field id="birthYear" label="Birth year" hint="Only your age range is ever shown" error={errors.birthYear?.message}>
            <Input id="birthYear" type="number" aria-invalid={!!errors.birthYear} {...form.register('birthYear', { valueAsNumber: true })} />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 text-lg font-semibold">Upcoming plans</h2>
        <p className="mb-4 text-sm text-muted">Help travellers going to the same place at the same time find you.</p>
        <ul className="space-y-3">
          {plans.fields.map((f, i) => (
            <li key={f.id} className="grid items-end gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
              <Field id={`plan-${i}-place`} label="Destination">
                <Select id={`plan-${i}-place`} {...form.register(`upcomingPlans.${i}.placeId`)}>
                  {PLACES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}, {p.country}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id={`plan-${i}-from`} label="From" error={errors.upcomingPlans?.[i]?.from?.message}>
                <Input id={`plan-${i}-from`} type="date" {...form.register(`upcomingPlans.${i}.from`)} />
              </Field>
              <Field id={`plan-${i}-to`} label="To" error={errors.upcomingPlans?.[i]?.to?.message}>
                <Input id={`plan-${i}-to`} type="date" {...form.register(`upcomingPlans.${i}.to`)} />
              </Field>
              <Button variant="ghost" aria-label="Remove plan" onClick={() => plans.remove(i)}>
                <Trash2 className="size-4 text-red-600" />
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => plans.append({ placeId: PLACES[0].id, from: '', to: '' })}>
          <Plus className="size-4" aria-hidden /> Add plan
        </Button>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 text-lg font-semibold">Privacy</h2>
        <p className="mb-4 text-sm text-muted">Choose who can see each part of your profile. Private fields are never sent to other users.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {PRIVACY_FIELDS.map((field) => (
            <Field key={field} id={`privacy-${field}`} label={privacyLabels[field]}>
              <Select id={`privacy-${field}`} {...form.register(`privacy.${field}`)}>
                <option value="PUBLIC">Everyone</option>
                <option value="CONNECTIONS">Connections only</option>
                <option value="PRIVATE">Only me</option>
              </Select>
            </Field>
          ))}
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={save.isPending} disabled={!isDirty}>
          Save profile
        </Button>
        {save.isSuccess && !isDirty && <span className="text-sm text-green-700">Saved!</span>}
        {save.isError && <span role="alert" className="text-sm text-red-600">{errorMessage(save.error)}</span>}
      </div>
    </form>
  );
}

function BlockedUsers() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['blocks'], queryFn: () => api<UserSummary[]>('/blocks') });
  const unblock = useMutation({
    mutationFn: (id: string) => api(`/blocks/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  return (
    <Card className="p-6">
      <h2 className="mb-3 text-lg font-semibold">Blocked travellers</h2>
      {!data?.length ? (
        <p className="text-sm text-muted">You haven’t blocked anyone.</p>
      ) : (
        <ul className="divide-y divide-line">
          {data.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2">
              <Avatar name={u.displayName} size="sm" />
              <span className="flex-1 text-sm">{u.displayName}</span>
              <Button size="sm" variant="secondary" onClick={() => unblock.mutate(u.id)}>
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const user = useAuth((s) => s.user)!;
  const { preference, setPreference } = useTheme();
  const queryClient = useQueryClient();
  const [formVersion, setFormVersion] = useState(0);
  const reset = useMutation({
    mutationFn: () => api('/dev/reset', { method: 'POST' }),
    onSuccess: async () => {
      const me = await api<User>('/me');
      useAuth.getState().setUser(me);
      setFormVersion((v) => v + 1);
      await queryClient.invalidateQueries();
    },
  });

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileForm key={`${user.id}-${formVersion}`} user={user} />
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-3 text-lg font-semibold">Appearance</h2>
            <Field id="theme" label="Theme">
              <Select id="theme" value={preference} onChange={(e) => setPreference(e.target.value as ThemePreference)}>
                <option value="system">Match system</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </Field>
          </Card>
          <BlockedUsers />
          <Card className="p-6">
            <h2 className="mb-1 text-lg font-semibold">Demo data</h2>
            <p className="mb-3 text-sm text-muted">
              This build runs on a mock API stored in your browser. Reset to restore the original demo trips, travellers and journeys.
            </p>
            <Button
              variant="secondary"
              loading={reset.isPending}
              onClick={() => window.confirm('Reset all demo data? Your changes will be lost.') && reset.mutate()}
            >
              Reset demo data
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
