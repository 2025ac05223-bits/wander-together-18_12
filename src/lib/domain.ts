import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import type {
  Journey,
  PortfolioStats,
  PublicProfile,
  Relation,
  Trip,
  TripRole,
  TripStatus,
  TravellerMatch,
  User,
  Visibility,
} from '@/types';

/** ISO date (yyyy-MM-dd) strings compare correctly as strings. */
export const todayISO = (now = new Date()): string => format(now, 'yyyy-MM-dd');

export function deriveTripStatus(trip: Pick<Trip, 'status' | 'startDate' | 'endDate'>, today: string): TripStatus {
  if (trip.status === 'CANCELLED' || trip.status === 'COMPLETED') return trip.status;
  if (today > trip.endDate) return 'COMPLETED';
  if (today >= trip.startDate) return 'ONGOING';
  return 'PLANNING';
}

export const canEditTrip = (role: TripRole | null | undefined): boolean => role === 'OWNER' || role === 'EDITOR';

export function datesOverlap(aFrom: string, aTo: string, bFrom: string, bTo: string): boolean {
  return aFrom <= bTo && bFrom <= aTo;
}

export function tripDays(startDate: string, endDate: string): string[] {
  const start = parseISO(startDate);
  const count = differenceInCalendarDays(parseISO(endDate), start) + 1;
  return Array.from({ length: Math.max(count, 0) }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'));
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function portfolioStats(journeys: Journey[]): PortfolioStats {
  const sorted = [...journeys].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const places = sorted.flatMap((j) => j.places);
  const countryJourneyCount = new Map<string, number>();
  for (const j of sorted) {
    for (const country of new Set(j.places.map((p) => p.country))) {
      countryJourneyCount.set(country, (countryJourneyCount.get(country) ?? 0) + 1);
    }
  }
  let distance = 0;
  for (let i = 1; i < places.length; i++) distance += haversineKm(places[i - 1], places[i]);

  const mostVisitedCountry =
    [...countryJourneyCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;

  return {
    journeys: journeys.length,
    countries: countryJourneyCount.size,
    cities: new Set(places.map((p) => `${p.countryCode}:${p.city}`)).size,
    continents: new Set(places.map((p) => p.continent)).size,
    totalDays: sorted.reduce(
      (sum, j) => sum + differenceInCalendarDays(parseISO(j.endDate), parseISO(j.startDate)) + 1,
      0,
    ),
    distanceKm: Math.round(distance),
    mostVisitedCountry,
  };
}

export function ageRange(birthYear: number, currentYear: number): string {
  const age = currentYear - birthYear;
  if (age < 25) return '18–24';
  if (age < 35) return '25–34';
  if (age < 45) return '35–44';
  if (age < 55) return '45–54';
  return '55+';
}

export function canSee(visibility: Visibility, relation: Relation): boolean {
  if (relation === 'SELF' || visibility === 'PUBLIC') return true;
  return visibility === 'CONNECTIONS' && relation === 'CONNECTED';
}

/** Strips every field the viewer is not allowed to see (spec B-10). */
export function toPublicProfile(
  user: User,
  relation: Relation,
  currentYear: number,
  connectionId?: string,
): PublicProfile {
  const show = (field: keyof User['privacy']) => canSee(user.privacy[field], relation);
  const profile: PublicProfile = {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    relation,
  };
  if (connectionId) profile.connectionId = connectionId;
  if (show('bio')) profile.bio = user.bio;
  if (show('homeCity')) profile.homeCity = user.homeCity;
  if (show('languages')) profile.languages = user.languages;
  if (show('interests')) profile.interests = user.interests;
  if (show('travelStyle')) profile.travelStyle = user.travelStyle;
  if (show('age')) profile.ageRange = ageRange(user.birthYear, currentYear);
  if (show('upcomingPlans')) profile.upcomingPlans = user.upcomingPlans;
  return profile;
}

export interface TravellerFilters {
  destination?: string;
  from?: string;
  to?: string;
  interest?: string;
  language?: string;
  budget?: string;
}

const lower = (values: string[] | undefined) => (values ?? []).map((v) => v.toLowerCase());

/**
 * Scores a candidate against the viewer (spec B-2, B-7). Only fields visible
 * to the viewer are used, so private data can never influence ranking.
 * Returns null when the candidate does not satisfy the filters.
 */
export function matchTraveller(viewer: User, candidate: PublicProfile, filters: TravellerFilters): TravellerMatch | null {
  const plans = candidate.upcomingPlans ?? [];
  const inWindow = (p: { from: string; to: string }) =>
    !filters.from || !filters.to || datesOverlap(p.from, p.to, filters.from, filters.to);

  if (filters.destination && !plans.some((p) => p.placeId === filters.destination && inWindow(p))) return null;
  if (!filters.destination && filters.from && filters.to && !plans.some(inWindow)) return null;
  if (filters.interest && !lower(candidate.interests).includes(filters.interest.toLowerCase())) return null;
  if (filters.language && !lower(candidate.languages).includes(filters.language.toLowerCase())) return null;
  if (filters.budget && candidate.travelStyle?.budget !== filters.budget) return null;

  const overlappingPlans = plans.filter((p) =>
    viewer.upcomingPlans.some((v) => v.placeId === p.placeId && datesOverlap(v.from, v.to, p.from, p.to)),
  );
  const viewerInterests = lower(viewer.interests);
  const sharedInterests = (candidate.interests ?? []).filter((i) => viewerInterests.includes(i.toLowerCase()));
  const sharedLanguages = lower(candidate.languages).filter((l) => lower(viewer.languages).includes(l));

  const score =
    overlappingPlans.length * 10 +
    sharedInterests.length * 3 +
    sharedLanguages.length * 2 +
    (candidate.travelStyle?.budget === viewer.travelStyle.budget ? 2 : 0);

  return { profile: candidate, score, sharedInterests, overlappingPlans };
}

export function formatMoney(money: { amount: number; currency: string }): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: money.currency }).format(money.amount / 100);
}
