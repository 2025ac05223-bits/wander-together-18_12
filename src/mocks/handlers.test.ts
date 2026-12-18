import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetDb } from './db';
import { handlers } from './handlers';

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());
beforeEach(() => resetDb());

/** Calls the mock API as the given seeded user id. */
async function call(as: string | null, method: string, path: string, body?: unknown) {
  const res = await fetch(`${location.origin}/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(as ? { Authorization: `Bearer ${as}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

const item = { day: '', type: 'ACTIVITY', title: 'Snorkelling', startTime: '', placeId: '', costAmount: '', currency: 'INR', url: '', notes: '' };

describe('trip permissions', () => {
  it('lets editors add itinerary items but forbids viewers', async () => {
    const { data } = await call('u-priya', 'GET', '/trips/t-goa');
    const day = data.trip.startDate;
    expect((await call('u-sara', 'POST', '/trips/t-goa/itinerary-items', { ...item, day })).status).toBe(201);

    await call('u-priya', 'PATCH', '/trips/t-goa/members/u-sara', { role: 'VIEWER' });
    expect((await call('u-sara', 'POST', '/trips/t-goa/itinerary-items', { ...item, day })).status).toBe(403);
  });

  it('hides private trips from non-members', async () => {
    expect((await call('u-arjun', 'GET', '/trips/t-goa')).status).toBe(404);
    expect((await call('u-arjun', 'GET', '/trips/t-japan')).status).toBe(200);
  });

  it('rejects revoked invite links', async () => {
    const { data: invite } = await call('u-priya', 'POST', '/trips/t-goa/invites', { role: 'EDITOR', expiresInDays: 7 });
    await call('u-priya', 'DELETE', `/trips/t-goa/invites/${invite.id}`);
    expect((await call('u-arjun', 'POST', `/invites/${invite.code}/accept`)).status).toBe(410);
  });

  it('adds completed trips to every member’s portfolio', async () => {
    await call('u-priya', 'POST', '/trips/t-goa/complete');
    const { data } = await call('u-sara', 'GET', '/journeys');
    expect(data.some((j: { tripId: string }) => j.tripId === 't-goa')).toBe(true);
  });
});

describe('connections and safety', () => {
  it('only allows direct messages between connected travellers', async () => {
    expect((await call('u-priya', 'POST', '/threads', { userId: 'u-kenji' })).status).toBe(403);
    expect((await call('u-priya', 'POST', '/threads', { userId: 'u-sara' })).status).toBe(200);
  });

  it('removes blocked travellers from search in both directions', async () => {
    await call('u-lena', 'POST', '/blocks', { userId: 'u-priya' });
    const ids = (res: { data: { profile: { id: string } }[] }) => res.data.map((m) => m.profile.id);
    expect(ids(await call('u-priya', 'GET', '/discover/travellers'))).not.toContain('u-lena');
    expect(ids(await call('u-lena', 'GET', '/discover/travellers'))).not.toContain('u-priya');
  });

  it('never exposes private profile fields to other users', async () => {
    const { data } = await call('u-priya', 'GET', '/users/lena');
    expect(data.profile).not.toHaveProperty('ageRange');
    const anon = await call(null, 'GET', '/users/maya');
    expect(anon.data.profile).not.toHaveProperty('bio');
  });
});
