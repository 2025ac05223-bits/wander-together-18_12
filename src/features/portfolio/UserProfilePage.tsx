import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Flag, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Field, Spinner, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateRange, labelize } from '@/lib/format';
import { placeById } from '@/lib/places';
import type { PublicProfile, UserPage } from '@/types';
import { ConnectButton } from '@/features/connections/ConnectButton';
import { JourneyTimeline, PortfolioMap, StatsGrid } from '@/features/portfolio/PortfolioViews';

function SafetyActions({ profile }: { profile: PublicProfile }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [reported, setReported] = useState(false);
  const block = useMutation({
    mutationFn: () => api('/blocks', { method: 'POST', body: { userId: profile.id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries();
      navigate('/discover');
    },
  });
  const report = useMutation({
    mutationFn: () => api('/reports', { method: 'POST', body: { targetType: 'USER', targetId: profile.id, reason } }),
    onSuccess: () => {
      setReporting(false);
      setReported(true);
    },
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => window.confirm(`Block ${profile.displayName}? They won’t be able to find or contact you.`) && block.mutate()}
          loading={block.isPending}
        >
          <Ban className="size-4" aria-hidden /> Block
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setReporting((r) => !r)} disabled={reported}>
          <Flag className="size-4" aria-hidden /> {reported ? 'Reported' : 'Report'}
        </Button>
      </div>
      {reporting && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            report.mutate();
          }}
        >
          <Field id="report-reason" label="What’s wrong?">
            <Textarea id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
          </Field>
          <Button size="sm" variant="danger" type="submit" loading={report.isPending}>
            Send report
          </Button>
        </form>
      )}
      {(block.isError || report.isError) && <p role="alert" className="text-xs text-red-600">{errorMessage(block.error ?? report.error)}</p>}
      {reported && <p className="text-xs text-muted">Thanks — our moderation team will review this.</p>}
    </div>
  );
}

export default function UserProfilePage() {
  const { username = '' } = useParams();
  const loggedIn = !!useAuth((s) => s.token);
  const { data, isPending, error } = useQuery({
    queryKey: ['user', username, loggedIn],
    queryFn: () => api<UserPage>(`/users/${username}`),
    retry: false,
  });

  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  const { profile, journeys, stats } = data;
  const isSelf = profile.relation === 'SELF';

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex flex-col gap-6 sm:flex-row">
          <Avatar name={profile.displayName} url={profile.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                {profile.displayName}
                {profile.emailVerified && profile.phoneVerified && <ShieldCheck className="size-5 text-ocean-600" aria-label="Verified" />}
              </h1>
              <p className="text-sm text-muted">
                @{profile.username}
                {profile.homeCity && ` · ${profile.homeCity}`}
                {profile.ageRange && ` · ${profile.ageRange}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {profile.emailVerified && <Badge tone="green">Email verified</Badge>}
              {profile.phoneVerified && <Badge tone="green">Phone verified</Badge>}
              {profile.relation === 'CONNECTED' && <Badge tone="ocean">Connected</Badge>}
            </div>
            {profile.bio && <p>{profile.bio}</p>}
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              {profile.languages && profile.languages.length > 0 && (
                <div>
                  <dt className="font-medium text-muted">Languages</dt>
                  <dd>{profile.languages.join(', ')}</dd>
                </div>
              )}
              {profile.travelStyle && (
                <div>
                  <dt className="font-medium text-muted">Travel style</dt>
                  <dd>
                    {labelize(profile.travelStyle.budget)} budget · {labelize(profile.travelStyle.pace)} pace
                  </dd>
                </div>
              )}
              {profile.interests && profile.interests.length > 0 && (
                <div>
                  <dt className="font-medium text-muted">Interests</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {profile.interests.map((i) => (
                      <Badge key={i}>{i}</Badge>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
            {profile.upcomingPlans && profile.upcomingPlans.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-muted">Upcoming plans</h2>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {profile.upcomingPlans.map((p) => (
                    <li key={`${p.placeId}-${p.from}`} className="inline-flex items-center gap-1 rounded-full bg-ocean-50 px-3 py-1 text-sm text-ocean-900 dark:bg-ocean-900/40 dark:text-ocean-100">
                      <MapPin className="size-3.5" aria-hidden /> {placeById(p.placeId)?.name} · {formatDateRange(p.from, p.to)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:w-56">
            {isSelf ? (
              <Link to="/settings" className="rounded-lg border border-line px-4 py-2 text-center text-sm font-medium hover:bg-raised">
                Edit profile
              </Link>
            ) : loggedIn ? (
              <>
                <ConnectButton profile={profile} />
                <SafetyActions profile={profile} />
              </>
            ) : (
              <Link to="/signup" className="rounded-lg bg-sunset-500 px-4 py-2 text-center text-sm font-medium text-white hover:bg-sunset-600">
                Join to connect
              </Link>
            )}
          </div>
        </div>
      </Card>

      <section aria-labelledby="portfolio-heading" className="space-y-6">
        <h2 id="portfolio-heading" className="text-xl font-bold">
          Travel portfolio
        </h2>
        {journeys === null ? (
          <EmptyState icon={<Lock className="size-6" />} title="This portfolio is private" description="Connect with this traveller to see more." />
        ) : journeys.length === 0 ? (
          <Card className="p-6 text-sm text-muted">No journeys shared yet.</Card>
        ) : (
          <>
            {stats && <StatsGrid stats={stats} />}
            <PortfolioMap journeys={journeys} />
            <JourneyTimeline journeys={journeys} />
          </>
        )}
      </section>
    </div>
  );
}
