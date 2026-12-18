import { z } from 'zod';
import { ITINERARY_TYPES } from '@/types';

/**
 * Schemas shared by forms (client-side validation) and the mock API
 * (server-side validation), so both sides enforce the same rules.
 */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date');
const visibility = z.enum(['PUBLIC', 'CONNECTIONS', 'PRIVATE']);

export const loginSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  displayName: z.string().trim().min(2, 'At least 2 characters').max(60),
  username: z.string().regex(/^[a-z0-9_]{3,20}$/, '3–20 lowercase letters, numbers or _'),
  email: z.email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const tripSchema = z
  .object({
    title: z.string().trim().min(3, 'At least 3 characters').max(80),
    description: z.string().max(1000),
    destinationIds: z.array(z.string()).min(1, 'Choose at least one destination'),
    startDate: isoDate,
    endDate: isoDate,
    visibility: z.enum(['PRIVATE', 'PUBLIC']),
    openToJoin: z.boolean(),
    maxMembers: z.number().int().min(2, 'At least 2').max(50, 'At most 50'),
    coverImageUrl: z.union([z.literal(''), z.url('Enter a valid URL')]),
  })
  .refine((t) => t.endDate >= t.startDate, { path: ['endDate'], message: 'End date must be on or after start date' });
export type TripInput = z.infer<typeof tripSchema>;

export const itineraryItemSchema = z.object({
  day: isoDate,
  type: z.enum(ITINERARY_TYPES),
  title: z.string().trim().min(1, 'Title is required').max(120),
  startTime: z.union([z.literal(''), z.string().regex(/^\d{2}:\d{2}$/)]),
  placeId: z.string(),
  costAmount: z.union([z.literal(''), z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 1200 or 12.50')]),
  currency: z.string().length(3),
  url: z.union([z.literal(''), z.url('Enter a valid URL')]),
  notes: z.string().max(1000),
});
export type ItineraryItemInput = z.infer<typeof itineraryItemSchema>;

export const reorderSchema = z.object({ day: isoDate, ids: z.array(z.string()) });

export const memberRoleSchema = z.object({ role: z.enum(['EDITOR', 'VIEWER']) });
export const inviteSchema = z.object({
  role: z.enum(['EDITOR', 'VIEWER']),
  expiresInDays: z.number().int().min(1).max(30),
});
export const joinRequestSchema = z.object({ message: z.string().max(300) });
export const joinDecisionSchema = z.object({ status: z.enum(['APPROVED', 'DECLINED']) });

export const connectionRequestSchema = z.object({ userId: z.string().min(1), message: z.string().max(300) });
export const connectionDecisionSchema = z.object({ status: z.enum(['ACCEPTED', 'DECLINED']) });

export const messageSchema = z.object({ body: z.string().trim().min(1, 'Message is empty').max(2000) });
export const reportSchema = z.object({
  targetType: z.enum(['USER', 'TRIP', 'MESSAGE']),
  targetId: z.string().min(1),
  reason: z.string().trim().min(5, 'Tell us a little more').max(1000),
});

export const journeySchema = z
  .object({
    title: z.string().trim().min(3, 'At least 3 characters').max(80),
    startDate: isoDate,
    endDate: isoDate,
    placeIds: z.array(z.string()).min(1, 'Choose at least one place'),
    story: z.string().max(5000),
    photoUrls: z.array(z.url('Each photo must be a valid URL')).max(20),
    visibility,
  })
  .refine((j) => j.endDate >= j.startDate, { path: ['endDate'], message: 'End date must be on or after start date' });
export type JourneyInput = z.infer<typeof journeySchema>;

const upcomingPlanSchema = z
  .object({ placeId: z.string().min(1), from: isoDate, to: isoDate })
  .refine((p) => p.to >= p.from, { path: ['to'], message: 'End must be after start' });

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().max(500),
  homeCity: z.string().max(80),
  languages: z.array(z.string().trim().min(1)).max(10),
  interests: z.array(z.string().trim().min(1)).max(15),
  travelStyle: z.object({
    budget: z.enum(['BUDGET', 'MID', 'LUXURY']),
    pace: z.enum(['RELAXED', 'BALANCED', 'PACKED']),
  }),
  birthYear: z.number().int().min(1900),
  upcomingPlans: z.array(upcomingPlanSchema).max(10),
  privacy: z.object({
    bio: visibility,
    homeCity: visibility,
    languages: visibility,
    interests: visibility,
    travelStyle: visibility,
    age: visibility,
    upcomingPlans: visibility,
    portfolio: visibility,
  }),
});
export type ProfileInput = z.infer<typeof profileSchema>;
