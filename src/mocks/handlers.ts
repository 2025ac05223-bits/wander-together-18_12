import { http, HttpResponse, delay } from 'msw';
import type { z } from 'zod';
import { deriveTripStatus, matchTraveller, portfolioStats, todayISO, toPublicProfile, canSee, datesOverlap } from '@/lib/domain';
import { placeById } from '@/lib/places';
import {
  connectionDecisionSchema,
  connectionRequestSchema,
  inviteSchema,
  itineraryItemSchema,
  joinDecisionSchema,
  joinRequestSchema,
  journeySchema,
  loginSchema,
  memberRoleSchema,
  messageSchema,
  profileSchema,
  reorderSchema,
  reportSchema,
  signupSchema,
  tripSchema,
} from '@/lib/schemas';
import type {
  ConnectionsResponse,
  ItineraryItem,
  Journey,
  Place,
  PublicTrip,
  Relation,
  ThreadListItem,
  Trip,
  TripDetail,
  TripListItem,
  TripRole,
  User,
  UserPage,
  UserSummary,
} from '@/types';
import { getDb, newId, resetDb, saveDb } from './db';
import type { Db } from './seed';

const API = '/api/v1';

type Params = Record<string, string | readonly string[] | undefined>;
interface Ctx {
  request: Request;
  params: Record<string, string>;
  viewer: User;
  db: Db;
}

const fail = (status: number, message: string) => HttpResponse.json({ message }, { status });

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  const body: unknown = await request.json().catch(() => null);
  const result = schema.safeParse(body);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? 'Invalid request');
  return result.data;
}

const stringParams = (params: Params) =>
  Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v ?? '')]));

function viewerFrom(request: Request, db: Db): User | undefined {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  return db.users.find((u) => u.id === token);
}

/** Wraps a resolver with auth, error mapping, persistence and simulated latency. */
function authed(fn: (ctx: Ctx) => Response | Promise<Response>) {
  return async ({ request, params }: { request: Request; params: Params }) => {
    await delay(150);
    const db = getDb();
    const viewer = viewerFrom(request, db);
    if (!viewer) return fail(401, 'Please log in');
    try {
      const res = await fn({ request, params: stringParams(params), viewer, db });
      if (request.method !== 'GET') saveDb();
      return res;
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message);
      throw e;
    }
  };
}

const summary = (u: User): UserSummary => ({ id: u.id, username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl });
const userById = (db: Db, id: string) => {
  const u = db.users.find((x) => x.id === id);
  if (!u) throw new HttpError(404, 'User not found');
  return u;
};
const currentYear = () => new Date().getFullYear();
const today = () => todayISO();

const isBlocked = (db: Db, a: string, b: string) =>
  db.blocks.some((x) => (x.blockerId === a && x.blockedId === b) || (x.blockerId === b && x.blockedId === a));

function relationBetween(db: Db, viewerId: string, otherId: string): { relation: Relation; connectionId?: string } {
  if (viewerId === otherId) return { relation: 'SELF' };
  const c = db.connections.find(
    (x) =>
      x.status !== 'DECLINED' &&
      ((x.requesterId === viewerId && x.addresseeId === otherId) || (x.requesterId === otherId && x.addresseeId === viewerId)),
  );
  if (!c) return { relation: 'NONE' };
  if (c.status === 'ACCEPTED') return { relation: 'CONNECTED', connectionId: c.id };
  return { relation: c.requesterId === viewerId ? 'PENDING_OUT' : 'PENDING_IN', connectionId: c.id };
}

const withStatus = (t: Trip): Trip => ({ ...t, status: deriveTripStatus(t, today()) });
const roleIn = (db: Db, tripId: string, userId: string): TripRole | null =>
  db.members.find((m) => m.tripId === tripId && m.userId === userId)?.role ?? null;

function tripOr404(db: Db, id: string): Trip {
  const t = db.trips.find((x) => x.id === id);
  if (!t) throw new HttpError(404, 'Trip not found');
  return t;
}

function requireRole(db: Db, tripId: string, userId: string, allowed: TripRole[]): TripRole {
  const role = roleIn(db, tripId, userId);
  if (!role) throw new HttpError(404, 'Trip not found');
  if (!allowed.includes(role)) throw new HttpError(403, 'You do not have permission to do that');
  return role;
}

const placesFromIds = (ids: string[]): Place[] =>
  ids.map((id) => {
    const p = placeById(id);
    if (!p) throw new HttpError(400, `Unknown place ${id}`);
    return p;
  });

/** Adds completed trips to members' portfolios (spec C-1). */
function syncCompletedTrips(db: Db, userId: string) {
  for (const m of db.members.filter((x) => x.userId === userId && !x.hiddenFromPortfolio)) {
    const trip = db.trips.find((t) => t.id === m.tripId);
    if (!trip || deriveTripStatus(trip, today()) !== 'COMPLETED') continue;
    if (db.journeys.some((j) => j.userId === userId && j.tripId === trip.id)) continue;
    db.journeys.push({
      id: newId('j'),
      userId,
      tripId: trip.id,
      title: trip.title,
      startDate: trip.startDate,
      endDate: trip.endDate,
      places: trip.destinations,
      story: trip.description,
      photos: [],
      visibility: 'PUBLIC',
      createdAt: new Date().toISOString(),
    });
  }
}

function tripDetail(db: Db, trip: Trip, viewerId: string): TripDetail {
  const myRole = roleIn(db, trip.id, viewerId);
  return {
    trip: withStatus(trip),
    myRole,
    members: db.members
      .filter((m) => m.tripId === trip.id)
      .map((m) => ({ ...m, user: summary(userById(db, m.userId)) })),
    invites: myRole === 'OWNER' ? db.invites.filter((i) => i.tripId === trip.id && !i.revokedAt) : [],
    joinRequests:
      myRole === 'OWNER'
        ? db.joinRequests
            .filter((r) => r.tripId === trip.id && r.status === 'PENDING')
            .map((r) => ({ ...r, user: summary(userById(db, r.userId)) }))
        : [],
    myJoinRequest:
      db.joinRequests.filter((r) => r.tripId === trip.id && r.userId === viewerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null,
  };
}

function addMember(db: Db, trip: Trip, userId: string, role: TripRole) {
  if (roleIn(db, trip.id, userId)) return;
  if (db.members.filter((m) => m.tripId === trip.id).length >= trip.maxMembers) throw new HttpError(409, 'This trip is full');
  db.members.push({ tripId: trip.id, userId, role, joinedAt: new Date().toISOString(), hiddenFromPortfolio: false });
}

function itemFromInput(input: z.infer<typeof itineraryItemSchema>, existingPlace: Place | null = null) {
  return {
    day: input.day,
    type: input.type,
    title: input.title,
    startTime: input.startTime || null,
    place: !input.placeId ? null : existingPlace?.id === input.placeId ? existingPlace : placesFromIds([input.placeId])[0],
    cost: input.costAmount ? { amount: Math.round(Number(input.costAmount) * 100), currency: input.currency } : null,
    url: input.url || null,
    notes: input.notes,
  };
}

function visibleJourneys(db: Db, owner: User, relation: Relation): Journey[] | null {
  if (!canSee(owner.privacy.portfolio, relation)) return null;
  syncCompletedTrips(db, owner.id);
  return db.journeys
    .filter((j) => j.userId === owner.id && canSee(j.visibility, relation))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export const handlers = [
  // ---------- Auth ----------
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(200);
    const db = getDb();
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(400, 'Invalid email or password');
    const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
    if (!user || db.passwords[user.id] !== parsed.data.password) return fail(401, 'Invalid email or password');
    return HttpResponse.json({ token: user.id, user });
  }),

  http.post(`${API}/auth/signup`, async ({ request }) => {
    await delay(200);
    const db = getDb();
    const parsed = signupSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Invalid request');
    const { email, username, displayName, password } = parsed.data;
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return fail(409, 'That email is already registered');
    if (db.users.some((u) => u.username === username)) return fail(409, 'That username is taken');
    const user: User = {
      id: newId('u'),
      email,
      username,
      displayName,
      avatarUrl: '',
      bio: '',
      homeCity: '',
      languages: [],
      interests: [],
      travelStyle: { budget: 'MID', pace: 'BALANCED' },
      birthYear: currentYear() - 25,
      emailVerified: false,
      phoneVerified: false,
      upcomingPlans: [],
      privacy: {
        bio: 'PUBLIC', homeCity: 'PUBLIC', languages: 'PUBLIC', interests: 'PUBLIC',
        travelStyle: 'PUBLIC', age: 'CONNECTIONS', upcomingPlans: 'PUBLIC', portfolio: 'PUBLIC',
      },
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    db.passwords[user.id] = password;
    saveDb();
    return HttpResponse.json({ token: user.id, user }, { status: 201 });
  }),

  http.post(`${API}/dev/reset`, async () => {
    resetDb();
    return new HttpResponse(null, { status: 204 });
  }),

  // ---------- Me & users ----------
  http.get(`${API}/me`, authed(({ viewer }) => HttpResponse.json(viewer))),

  http.patch(
    `${API}/me`,
    authed(async ({ request, viewer }) => {
      const input = await parseBody(request, profileSchema);
      if (currentYear() - input.birthYear < 18) throw new HttpError(400, 'You must be at least 18 to use Wander Together');
      Object.assign(viewer, input);
      return HttpResponse.json(viewer);
    }),
  ),

  http.get(`${API}/users/:username`, async ({ request, params }) => {
    await delay(150);
    const db = getDb();
    // Public portfolios (spec C-9) are viewable without logging in; anonymous visitors see PUBLIC data only.
    const viewer = viewerFrom(request, db);
    const user = db.users.find((u) => u.username === params.username);
    if (!user || (viewer && isBlocked(db, viewer.id, user.id))) return fail(404, 'Traveller not found');
    const { relation, connectionId } = viewer ? relationBetween(db, viewer.id, user.id) : { relation: 'NONE' as const, connectionId: undefined };
    const journeys = visibleJourneys(db, user, relation);
    const page: UserPage = {
      profile: toPublicProfile(user, relation, currentYear(), connectionId),
      journeys,
      stats: journeys ? portfolioStats(journeys) : null,
    };
    return HttpResponse.json(page);
  }),

  // ---------- Trips ----------
  http.get(
    `${API}/trips`,
    authed(({ viewer, db }) => {
      const list: TripListItem[] = db.members
        .filter((m) => m.userId === viewer.id)
        .map((m) => {
          const trip = tripOr404(db, m.tripId);
          return { ...withStatus(trip), role: m.role, memberCount: db.members.filter((x) => x.tripId === trip.id).length };
        })
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
      return HttpResponse.json(list);
    }),
  ),

  http.post(
    `${API}/trips`,
    authed(async ({ request, viewer, db }) => {
      const input = await parseBody(request, tripSchema);
      const now = new Date().toISOString();
      const trip: Trip = {
        id: newId('t'),
        ownerId: viewer.id,
        title: input.title,
        description: input.description,
        coverImageUrl: input.coverImageUrl,
        destinations: placesFromIds(input.destinationIds),
        startDate: input.startDate,
        endDate: input.endDate,
        visibility: input.visibility,
        openToJoin: input.visibility === 'PUBLIC' && input.openToJoin,
        maxMembers: input.maxMembers,
        status: 'PLANNING',
        createdAt: now,
        updatedAt: now,
      };
      db.trips.push(trip);
      db.members.push({ tripId: trip.id, userId: viewer.id, role: 'OWNER', joinedAt: now, hiddenFromPortfolio: false });
      return HttpResponse.json(withStatus(trip), { status: 201 });
    }),
  ),

  http.get(
    `${API}/trips/:tripId`,
    authed(({ params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      const isMember = !!roleIn(db, trip.id, viewer.id);
      if (!isMember && (trip.visibility !== 'PUBLIC' || isBlocked(db, viewer.id, trip.ownerId))) {
        throw new HttpError(404, 'Trip not found');
      }
      return HttpResponse.json(tripDetail(db, trip, viewer.id));
    }),
  ),

  http.patch(
    `${API}/trips/:tripId`,
    authed(async ({ request, params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      const role = requireRole(db, trip.id, viewer.id, ['OWNER', 'EDITOR']);
      const input = await parseBody(request, tripSchema);
      if (role !== 'OWNER' && (input.visibility !== trip.visibility || input.openToJoin !== trip.openToJoin || input.maxMembers !== trip.maxMembers)) {
        throw new HttpError(403, 'Only the owner can change visibility and membership settings');
      }
      Object.assign(trip, {
        title: input.title,
        description: input.description,
        coverImageUrl: input.coverImageUrl,
        destinations: placesFromIds(input.destinationIds),
        startDate: input.startDate,
        endDate: input.endDate,
        visibility: input.visibility,
        openToJoin: input.visibility === 'PUBLIC' && input.openToJoin,
        maxMembers: input.maxMembers,
        updatedAt: new Date().toISOString(),
      });
      return HttpResponse.json(withStatus(trip));
    }),
  ),

  http.delete(
    `${API}/trips/:tripId`,
    authed(({ params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      requireRole(db, trip.id, viewer.id, ['OWNER']);
      db.trips = db.trips.filter((t) => t.id !== trip.id);
      db.members = db.members.filter((m) => m.tripId !== trip.id);
      db.items = db.items.filter((i) => i.tripId !== trip.id);
      db.invites = db.invites.filter((i) => i.tripId !== trip.id);
      db.joinRequests = db.joinRequests.filter((r) => r.tripId !== trip.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.post(
    `${API}/trips/:tripId/complete`,
    authed(({ params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      requireRole(db, trip.id, viewer.id, ['OWNER']);
      trip.status = 'COMPLETED';
      trip.updatedAt = new Date().toISOString();
      for (const m of db.members.filter((x) => x.tripId === trip.id)) syncCompletedTrips(db, m.userId);
      return HttpResponse.json(withStatus(trip));
    }),
  ),

  // ---------- Members, invites, join requests ----------
  http.patch(
    `${API}/trips/:tripId/members/:userId`,
    authed(async ({ request, params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER']);
      const { role } = await parseBody(request, memberRoleSchema);
      const member = db.members.find((m) => m.tripId === params.tripId && m.userId === params.userId);
      if (!member) throw new HttpError(404, 'Member not found');
      if (member.role === 'OWNER') throw new HttpError(400, 'The owner’s role cannot be changed');
      member.role = role;
      return HttpResponse.json(member);
    }),
  ),

  http.delete(
    `${API}/trips/:tripId/members/:userId`,
    authed(({ params, viewer, db }) => {
      const myRole = requireRole(db, params.tripId, viewer.id, ['OWNER', 'EDITOR', 'VIEWER']);
      const target = db.members.find((m) => m.tripId === params.tripId && m.userId === params.userId);
      if (!target) throw new HttpError(404, 'Member not found');
      if (target.role === 'OWNER') throw new HttpError(400, 'The owner cannot leave or be removed');
      if (myRole !== 'OWNER' && params.userId !== viewer.id) throw new HttpError(403, 'Only the owner can remove members');
      db.members = db.members.filter((m) => m !== target);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.post(
    `${API}/trips/:tripId/invites`,
    authed(async ({ request, params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER']);
      const input = await parseBody(request, inviteSchema);
      const invite = {
        id: newId('inv'),
        tripId: params.tripId,
        code: crypto.randomUUID().replace(/-/g, '').slice(0, 10),
        role: input.role,
        expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000).toISOString(),
        revokedAt: null,
        createdBy: viewer.id,
      };
      db.invites.push(invite);
      return HttpResponse.json(invite, { status: 201 });
    }),
  ),

  http.delete(
    `${API}/trips/:tripId/invites/:inviteId`,
    authed(({ params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER']);
      const invite = db.invites.find((i) => i.id === params.inviteId && i.tripId === params.tripId);
      if (!invite) throw new HttpError(404, 'Invite not found');
      invite.revokedAt = new Date().toISOString();
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.get(
    `${API}/invites/:code`,
    authed(({ params, viewer, db }) => {
      const invite = db.invites.find((i) => i.code === params.code);
      const trip = invite && db.trips.find((t) => t.id === invite.tripId);
      if (!invite || !trip) throw new HttpError(404, 'This invite link is invalid');
      const valid = !invite.revokedAt && invite.expiresAt > new Date().toISOString();
      return HttpResponse.json({
        trip: withStatus(trip),
        owner: summary(userById(db, trip.ownerId)),
        role: invite.role,
        valid,
        alreadyMember: !!roleIn(db, trip.id, viewer.id),
      });
    }),
  ),

  http.post(
    `${API}/invites/:code/accept`,
    authed(({ params, viewer, db }) => {
      const invite = db.invites.find((i) => i.code === params.code);
      const trip = invite && db.trips.find((t) => t.id === invite.tripId);
      if (!invite || !trip) throw new HttpError(404, 'This invite link is invalid');
      if (invite.revokedAt || invite.expiresAt <= new Date().toISOString()) throw new HttpError(410, 'This invite has expired or been revoked');
      if (isBlocked(db, viewer.id, trip.ownerId)) throw new HttpError(403, 'You cannot join this trip');
      addMember(db, trip, viewer.id, invite.role);
      return HttpResponse.json({ tripId: trip.id });
    }),
  ),

  http.post(
    `${API}/trips/:tripId/join-requests`,
    authed(async ({ request, params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      if (trip.visibility !== 'PUBLIC' || !trip.openToJoin || isBlocked(db, viewer.id, trip.ownerId)) {
        throw new HttpError(403, 'This trip is not accepting join requests');
      }
      if (roleIn(db, trip.id, viewer.id)) throw new HttpError(409, 'You are already a member');
      if (db.joinRequests.some((r) => r.tripId === trip.id && r.userId === viewer.id && r.status === 'PENDING')) {
        throw new HttpError(409, 'You already have a pending request');
      }
      const { message } = await parseBody(request, joinRequestSchema);
      const req = { id: newId('jr'), tripId: trip.id, userId: viewer.id, message, status: 'PENDING' as const, createdAt: new Date().toISOString() };
      db.joinRequests.push(req);
      return HttpResponse.json(req, { status: 201 });
    }),
  ),

  http.patch(
    `${API}/trips/:tripId/join-requests/:requestId`,
    authed(async ({ request, params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      requireRole(db, trip.id, viewer.id, ['OWNER']);
      const { status } = await parseBody(request, joinDecisionSchema);
      const req = db.joinRequests.find((r) => r.id === params.requestId && r.tripId === trip.id && r.status === 'PENDING');
      if (!req) throw new HttpError(404, 'Request not found');
      if (status === 'APPROVED') addMember(db, trip, req.userId, 'EDITOR');
      req.status = status;
      return HttpResponse.json(req);
    }),
  ),

  // ---------- Itinerary ----------
  http.get(
    `${API}/trips/:tripId/itinerary-items`,
    authed(({ params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER', 'EDITOR', 'VIEWER']);
      const items = db.items
        .filter((i) => i.tripId === params.tripId)
        .sort((a, b) => a.day.localeCompare(b.day) || a.order - b.order);
      return HttpResponse.json(items);
    }),
  ),

  http.post(
    `${API}/trips/:tripId/itinerary-items`,
    authed(async ({ request, params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      requireRole(db, trip.id, viewer.id, ['OWNER', 'EDITOR']);
      const input = await parseBody(request, itineraryItemSchema);
      if (input.day < trip.startDate || input.day > trip.endDate) throw new HttpError(400, 'Day must be within the trip dates');
      const sameDay = db.items.filter((i) => i.tripId === trip.id && i.day === input.day);
      const item: ItineraryItem = {
        id: newId('i'),
        tripId: trip.id,
        order: sameDay.length ? Math.max(...sameDay.map((i) => i.order)) + 1 : 0,
        createdBy: viewer.id,
        updatedAt: new Date().toISOString(),
        ...itemFromInput(input),
      };
      db.items.push(item);
      return HttpResponse.json(item, { status: 201 });
    }),
  ),

  http.patch(
    `${API}/trips/:tripId/itinerary-items/:itemId`,
    authed(async ({ request, params, viewer, db }) => {
      const trip = tripOr404(db, params.tripId);
      requireRole(db, trip.id, viewer.id, ['OWNER', 'EDITOR']);
      const item = db.items.find((i) => i.id === params.itemId && i.tripId === trip.id);
      if (!item) throw new HttpError(404, 'Item not found');
      const input = await parseBody(request, itineraryItemSchema);
      if (input.day < trip.startDate || input.day > trip.endDate) throw new HttpError(400, 'Day must be within the trip dates');
      Object.assign(item, itemFromInput(input, item.place), { updatedAt: new Date().toISOString() });
      return HttpResponse.json(item);
    }),
  ),

  http.delete(
    `${API}/trips/:tripId/itinerary-items/:itemId`,
    authed(({ params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER', 'EDITOR']);
      const before = db.items.length;
      db.items = db.items.filter((i) => !(i.id === params.itemId && i.tripId === params.tripId));
      if (db.items.length === before) throw new HttpError(404, 'Item not found');
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.post(
    `${API}/trips/:tripId/itinerary-items/reorder`,
    authed(async ({ request, params, viewer, db }) => {
      requireRole(db, params.tripId, viewer.id, ['OWNER', 'EDITOR']);
      const { day, ids } = await parseBody(request, reorderSchema);
      const dayItems = db.items.filter((i) => i.tripId === params.tripId && i.day === day);
      if (ids.length !== dayItems.length || !dayItems.every((i) => ids.includes(i.id))) {
        throw new HttpError(409, 'The itinerary changed. Refresh and try again.');
      }
      for (const item of dayItems) item.order = ids.indexOf(item.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---------- Discover ----------
  http.get(
    `${API}/discover/travellers`,
    authed(({ request, viewer, db }) => {
      const q = new URL(request.url).searchParams;
      const filters = {
        destination: q.get('destination') || undefined,
        from: q.get('from') || undefined,
        to: q.get('to') || undefined,
        interest: q.get('interest') || undefined,
        language: q.get('language') || undefined,
        budget: q.get('budget') || undefined,
      };
      const results = db.users
        .filter((u) => u.id !== viewer.id && !isBlocked(db, viewer.id, u.id))
        .map((u) => {
          const { relation, connectionId } = relationBetween(db, viewer.id, u.id);
          return matchTraveller(viewer, toPublicProfile(u, relation, currentYear(), connectionId), filters);
        })
        .filter((m) => m !== null)
        .sort((a, b) => b.score - a.score || a.profile.displayName.localeCompare(b.profile.displayName));
      return HttpResponse.json(results);
    }),
  ),

  http.get(
    `${API}/discover/trips`,
    authed(({ request, viewer, db }) => {
      const q = new URL(request.url).searchParams;
      const destination = q.get('destination');
      const from = q.get('from');
      const to = q.get('to');
      const results: PublicTrip[] = db.trips
        .filter(
          (t) =>
            t.visibility === 'PUBLIC' &&
            t.openToJoin &&
            deriveTripStatus(t, today()) === 'PLANNING' &&
            !roleIn(db, t.id, viewer.id) &&
            !isBlocked(db, viewer.id, t.ownerId) &&
            (!destination || t.destinations.some((p) => p.id === destination)) &&
            (!from || !to || datesOverlap(t.startDate, t.endDate, from, to)),
        )
        .map((t) => ({
          ...withStatus(t),
          owner: summary(userById(db, t.ownerId)),
          memberCount: db.members.filter((m) => m.tripId === t.id).length,
        }))
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
      return HttpResponse.json(results);
    }),
  ),

  // ---------- Connections ----------
  http.get(
    `${API}/connections`,
    authed(({ viewer, db }) => {
      const mine = db.connections.filter(
        (c) => (c.requesterId === viewer.id || c.addresseeId === viewer.id) && c.status !== 'DECLINED',
      );
      const withOther = (c: (typeof mine)[number]) => ({
        ...c,
        other: summary(userById(db, c.requesterId === viewer.id ? c.addresseeId : c.requesterId)),
      });
      const res: ConnectionsResponse = {
        accepted: mine.filter((c) => c.status === 'ACCEPTED').map(withOther),
        incoming: mine.filter((c) => c.status === 'PENDING' && c.addresseeId === viewer.id).map(withOther),
        outgoing: mine.filter((c) => c.status === 'PENDING' && c.requesterId === viewer.id).map(withOther),
      };
      return HttpResponse.json(res);
    }),
  ),

  http.post(
    `${API}/connections`,
    authed(async ({ request, viewer, db }) => {
      const { userId, message } = await parseBody(request, connectionRequestSchema);
      if (userId === viewer.id) throw new HttpError(400, 'You cannot connect with yourself');
      userById(db, userId);
      if (isBlocked(db, viewer.id, userId)) throw new HttpError(404, 'Traveller not found');
      const { relation, connectionId } = relationBetween(db, viewer.id, userId);
      if (relation === 'CONNECTED' || relation === 'PENDING_OUT') throw new HttpError(409, 'A request already exists');
      if (relation === 'PENDING_IN') {
        const existing = db.connections.find((c) => c.id === connectionId)!;
        existing.status = 'ACCEPTED';
        return HttpResponse.json(existing);
      }
      db.connections = db.connections.filter(
        (c) => !(c.status === 'DECLINED' && [c.requesterId, c.addresseeId].includes(userId) && [c.requesterId, c.addresseeId].includes(viewer.id)),
      );
      const conn = { id: newId('c'), requesterId: viewer.id, addresseeId: userId, status: 'PENDING' as const, message, createdAt: new Date().toISOString() };
      db.connections.push(conn);
      return HttpResponse.json(conn, { status: 201 });
    }),
  ),

  http.patch(
    `${API}/connections/:id`,
    authed(async ({ request, params, viewer, db }) => {
      const conn = db.connections.find((c) => c.id === params.id);
      if (!conn || conn.addresseeId !== viewer.id || conn.status !== 'PENDING') throw new HttpError(404, 'Request not found');
      const { status } = await parseBody(request, connectionDecisionSchema);
      conn.status = status;
      return HttpResponse.json(conn);
    }),
  ),

  http.delete(
    `${API}/connections/:id`,
    authed(({ params, viewer, db }) => {
      const conn = db.connections.find((c) => c.id === params.id);
      const canDelete =
        conn && ((conn.status === 'PENDING' && conn.requesterId === viewer.id) || (conn.status === 'ACCEPTED' && [conn.requesterId, conn.addresseeId].includes(viewer.id)));
      if (!canDelete) throw new HttpError(404, 'Connection not found');
      db.connections = db.connections.filter((c) => c !== conn);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---------- Messages ----------
  http.get(
    `${API}/threads`,
    authed(({ viewer, db }) => {
      const list: ThreadListItem[] = db.threads
        .filter((t) => t.participantIds.includes(viewer.id))
        .filter((t) => !t.participantIds.some((p) => p !== viewer.id && isBlocked(db, viewer.id, p)))
        .map((t) => {
          const msgs = db.messages.filter((m) => m.threadId === t.id);
          return {
            ...t,
            others: t.participantIds.filter((p) => p !== viewer.id).map((p) => summary(userById(db, p))),
            lastMessage: msgs[msgs.length - 1] ?? null,
          };
        })
        .sort((a, b) => (b.lastMessage?.createdAt ?? '').localeCompare(a.lastMessage?.createdAt ?? ''));
      return HttpResponse.json(list);
    }),
  ),

  http.post(
    `${API}/threads`,
    authed(async ({ request, viewer, db }) => {
      const body = (await request.json().catch(() => null)) as { userId?: string } | null;
      const userId = body?.userId ?? '';
      if (relationBetween(db, viewer.id, userId).relation !== 'CONNECTED' || isBlocked(db, viewer.id, userId)) {
        throw new HttpError(403, 'You can only message travellers you are connected with');
      }
      let thread = db.threads.find(
        (t) => t.type === 'DIRECT' && t.participantIds.length === 2 && t.participantIds.includes(viewer.id) && t.participantIds.includes(userId),
      );
      if (!thread) {
        thread = { id: newId('th'), type: 'DIRECT', tripId: null, participantIds: [viewer.id, userId] };
        db.threads.push(thread);
      }
      return HttpResponse.json(thread);
    }),
  ),

  http.get(
    `${API}/threads/:id/messages`,
    authed(({ params, viewer, db }) => {
      const thread = db.threads.find((t) => t.id === params.id && t.participantIds.includes(viewer.id));
      if (!thread) throw new HttpError(404, 'Conversation not found');
      return HttpResponse.json(db.messages.filter((m) => m.threadId === thread.id));
    }),
  ),

  http.post(
    `${API}/threads/:id/messages`,
    authed(async ({ request, params, viewer, db }) => {
      const thread = db.threads.find((t) => t.id === params.id && t.participantIds.includes(viewer.id));
      if (!thread) throw new HttpError(404, 'Conversation not found');
      const others = thread.participantIds.filter((p) => p !== viewer.id);
      if (thread.type === 'DIRECT' && others.some((o) => isBlocked(db, viewer.id, o) || relationBetween(db, viewer.id, o).relation !== 'CONNECTED')) {
        throw new HttpError(403, 'You can only message travellers you are connected with');
      }
      const { body } = await parseBody(request, messageSchema);
      const msg = { id: newId('m'), threadId: thread.id, senderId: viewer.id, body, createdAt: new Date().toISOString() };
      db.messages.push(msg);
      return HttpResponse.json(msg, { status: 201 });
    }),
  ),

  // ---------- Safety ----------
  http.get(
    `${API}/blocks`,
    authed(({ viewer, db }) =>
      HttpResponse.json(db.blocks.filter((b) => b.blockerId === viewer.id).map((b) => summary(userById(db, b.blockedId)))),
    ),
  ),

  http.post(
    `${API}/blocks`,
    authed(async ({ request, viewer, db }) => {
      const body = (await request.json().catch(() => null)) as { userId?: string } | null;
      const userId = body?.userId ?? '';
      userById(db, userId);
      if (userId === viewer.id) throw new HttpError(400, 'You cannot block yourself');
      if (!db.blocks.some((b) => b.blockerId === viewer.id && b.blockedId === userId)) {
        db.blocks.push({ blockerId: viewer.id, blockedId: userId, createdAt: new Date().toISOString() });
      }
      db.connections = db.connections.filter(
        (c) => !([c.requesterId, c.addresseeId].includes(viewer.id) && [c.requesterId, c.addresseeId].includes(userId)),
      );
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.delete(
    `${API}/blocks/:userId`,
    authed(({ params, viewer, db }) => {
      db.blocks = db.blocks.filter((b) => !(b.blockerId === viewer.id && b.blockedId === params.userId));
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  http.post(
    `${API}/reports`,
    authed(async ({ request, viewer, db }) => {
      const input = await parseBody(request, reportSchema);
      db.reports.push({ id: newId('r'), reporterId: viewer.id, createdAt: new Date().toISOString(), ...input });
      return new HttpResponse(null, { status: 201 });
    }),
  ),

  // ---------- Portfolio ----------
  http.get(
    `${API}/journeys`,
    authed(({ viewer, db }) => {
      syncCompletedTrips(db, viewer.id);
      saveDb();
      return HttpResponse.json(
        db.journeys.filter((j) => j.userId === viewer.id).sort((a, b) => b.startDate.localeCompare(a.startDate)),
      );
    }),
  ),

  http.get(
    `${API}/me/portfolio/stats`,
    authed(({ viewer, db }) => {
      syncCompletedTrips(db, viewer.id);
      return HttpResponse.json(portfolioStats(db.journeys.filter((j) => j.userId === viewer.id)));
    }),
  ),

  http.post(
    `${API}/journeys`,
    authed(async ({ request, viewer, db }) => {
      const input = await parseBody(request, journeySchema);
      const journey: Journey = {
        id: newId('j'),
        userId: viewer.id,
        tripId: null,
        title: input.title,
        startDate: input.startDate,
        endDate: input.endDate,
        places: placesFromIds(input.placeIds),
        story: input.story,
        photos: input.photoUrls.map((url) => ({ id: newId('p'), url, caption: '' })),
        visibility: input.visibility,
        createdAt: new Date().toISOString(),
      };
      db.journeys.push(journey);
      return HttpResponse.json(journey, { status: 201 });
    }),
  ),

  http.get(
    `${API}/journeys/:id`,
    authed(({ params, viewer, db }) => {
      const journey = db.journeys.find((j) => j.id === params.id);
      if (!journey) throw new HttpError(404, 'Journey not found');
      const owner = userById(db, journey.userId);
      const { relation } = relationBetween(db, viewer.id, owner.id);
      const visible =
        !isBlocked(db, viewer.id, owner.id) && canSee(owner.privacy.portfolio, relation) && canSee(journey.visibility, relation);
      if (!visible) throw new HttpError(404, 'Journey not found');
      return HttpResponse.json({ journey, owner: summary(owner), isOwner: relation === 'SELF' });
    }),
  ),

  http.patch(
    `${API}/journeys/:id`,
    authed(async ({ request, params, viewer, db }) => {
      const journey = db.journeys.find((j) => j.id === params.id && j.userId === viewer.id);
      if (!journey) throw new HttpError(404, 'Journey not found');
      const input = await parseBody(request, journeySchema);
      const keep = new Map(journey.photos.map((p) => [p.url, p]));
      Object.assign(journey, {
        title: input.title,
        startDate: input.startDate,
        endDate: input.endDate,
        places: placesFromIds(input.placeIds),
        story: input.story,
        photos: input.photoUrls.map((url) => keep.get(url) ?? { id: newId('p'), url, caption: '' }),
        visibility: input.visibility,
      });
      return HttpResponse.json(journey);
    }),
  ),

  http.delete(
    `${API}/journeys/:id`,
    authed(({ params, viewer, db }) => {
      const journey = db.journeys.find((j) => j.id === params.id && j.userId === viewer.id);
      if (!journey) throw new HttpError(404, 'Journey not found');
      if (journey.tripId) {
        const m = db.members.find((x) => x.tripId === journey.tripId && x.userId === viewer.id);
        if (m) m.hiddenFromPortfolio = true;
      }
      db.journeys = db.journeys.filter((j) => j !== journey);
      return new HttpResponse(null, { status: 204 });
    }),
  ),
];
