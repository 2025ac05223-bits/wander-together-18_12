import { describe, expect, it } from 'vitest';
import { placeById } from './places';
import { deriveTripStatus, matchTraveller, portfolioStats, toPublicProfile, tripDays } from './domain';
import type { Journey, PrivacyField, User, Visibility } from '@/types';

const place = (id: string) => placeById(id)!;

const journey = (over: Partial<Journey>): Journey => ({
  id: 'j',
  userId: 'u',
  tripId: null,
  title: 't',
  startDate: '2026-01-01',
  endDate: '2026-01-01',
  places: [],
  story: '',
  photos: [],
  visibility: 'PUBLIC',
  createdAt: '',
  ...over,
});

const privacy = (overrides: Partial<Record<PrivacyField, Visibility>> = {}): Record<PrivacyField, Visibility> => ({
  bio: 'PUBLIC',
  homeCity: 'PUBLIC',
  languages: 'PUBLIC',
  interests: 'PUBLIC',
  travelStyle: 'PUBLIC',
  age: 'PUBLIC',
  upcomingPlans: 'PUBLIC',
  portfolio: 'PUBLIC',
  ...overrides,
});

const user = (over: Partial<User>): User => ({
  id: 'u1',
  email: 'a@b.c',
  username: 'a',
  displayName: 'A',
  avatarUrl: '',
  bio: 'bio',
  homeCity: 'City',
  languages: ['English'],
  interests: ['hiking'],
  travelStyle: { budget: 'MID', pace: 'BALANCED' },
  birthYear: 1990,
  emailVerified: true,
  phoneVerified: false,
  upcomingPlans: [],
  privacy: privacy(),
  createdAt: '',
  ...over,
});

describe('portfolioStats', () => {
  it('counts distinct countries, cities, continents and inclusive days', () => {
    const stats = portfolioStats([
      journey({ id: 'a', startDate: '2025-01-01', endDate: '2025-01-03', places: [place('jaipur'), place('udaipur')] }),
      journey({ id: 'b', startDate: '2025-03-01', endDate: '2025-03-01', places: [place('goa')] }),
      journey({ id: 'c', startDate: '2025-05-01', endDate: '2025-05-02', places: [place('paris')] }),
    ]);
    expect(stats).toMatchObject({ journeys: 3, countries: 2, cities: 4, continents: 2, totalDays: 6, mostVisitedCountry: 'India' });
    expect(stats.distanceKm).toBeGreaterThan(6000);
  });

  it('handles an empty portfolio', () => {
    expect(portfolioStats([])).toEqual({
      journeys: 0, countries: 0, cities: 0, continents: 0, totalDays: 0, distanceKm: 0, mostVisitedCountry: null,
    });
  });
});

describe('toPublicProfile', () => {
  const u = user({ privacy: privacy({ bio: 'PRIVATE', homeCity: 'CONNECTIONS', age: 'CONNECTIONS' }) });

  it('omits private and connections-only fields for strangers', () => {
    const p = toPublicProfile(u, 'NONE', 2026);
    expect(p).not.toHaveProperty('bio');
    expect(p).not.toHaveProperty('homeCity');
    expect(p).not.toHaveProperty('ageRange');
    expect(p.interests).toEqual(['hiking']);
  });

  it('shows connections-only fields to connections but never private fields', () => {
    const p = toPublicProfile(u, 'CONNECTED', 2026);
    expect(p.homeCity).toBe('City');
    expect(p.ageRange).toBe('35–44');
    expect(p).not.toHaveProperty('bio');
  });

  it('shows everything to the owner', () => {
    expect(toPublicProfile(u, 'SELF', 2026).bio).toBe('bio');
  });
});

describe('matchTraveller', () => {
  const viewer = user({ id: 'v', upcomingPlans: [{ placeId: 'goa', from: '2027-01-10', to: '2027-01-15' }] });
  const candidate = (over: Partial<User>) => toPublicProfile(user({ id: 'c', ...over }), 'NONE', 2026);

  it('ranks overlapping trips above shared interests', () => {
    const overlapping = matchTraveller(viewer, candidate({ interests: [], upcomingPlans: [{ placeId: 'goa', from: '2027-01-14', to: '2027-01-20' }] }), {});
    const interestsOnly = matchTraveller(viewer, candidate({ interests: ['hiking'] }), {});
    expect(overlapping!.overlappingPlans).toHaveLength(1);
    expect(overlapping!.score).toBeGreaterThan(interestsOnly!.score);
  });

  it('filters by destination and date window', () => {
    const c = candidate({ upcomingPlans: [{ placeId: 'goa', from: '2027-01-14', to: '2027-01-20' }] });
    expect(matchTraveller(viewer, c, { destination: 'goa', from: '2027-01-01', to: '2027-01-15' })).not.toBeNull();
    expect(matchTraveller(viewer, c, { destination: 'goa', from: '2027-02-01', to: '2027-02-10' })).toBeNull();
    expect(matchTraveller(viewer, c, { destination: 'paris' })).toBeNull();
  });

  it('cannot match on fields hidden by privacy', () => {
    const hidden = candidate({ upcomingPlans: [{ placeId: 'goa', from: '2027-01-14', to: '2027-01-20' }], privacy: privacy({ upcomingPlans: 'PRIVATE' }) });
    expect(matchTraveller(viewer, hidden, { destination: 'goa' })).toBeNull();
    expect(matchTraveller(viewer, hidden, {})!.overlappingPlans).toEqual([]);
  });
});

describe('trip dates', () => {
  it('derives status from dates unless explicitly completed or cancelled', () => {
    const t = { startDate: '2026-12-10', endDate: '2026-12-20' };
    expect(deriveTripStatus({ ...t, status: 'PLANNING' }, '2026-12-01')).toBe('PLANNING');
    expect(deriveTripStatus({ ...t, status: 'PLANNING' }, '2026-12-20')).toBe('ONGOING');
    expect(deriveTripStatus({ ...t, status: 'PLANNING' }, '2026-12-21')).toBe('COMPLETED');
    expect(deriveTripStatus({ ...t, status: 'CANCELLED' }, '2026-12-15')).toBe('CANCELLED');
    expect(deriveTripStatus({ ...t, status: 'COMPLETED' }, '2026-12-01')).toBe('COMPLETED');
  });

  it('lists every day of a trip inclusively', () => {
    expect(tripDays('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
});
