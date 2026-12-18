import { createSeed, type Db } from './seed';

const STORAGE_KEY = 'wander-together:mock-db:v1';

function load(): Db {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return addMissingSeedUsers(JSON.parse(raw) as Db);
  } catch {
    // Corrupt or unavailable storage: fall back to fresh seed data.
  }
  return createSeed();
}

/** Adds demo accounts introduced after the data was first saved, keeping existing changes. */
function addMissingSeedUsers(db: Db): Db {
  const seed = createSeed();
  for (const user of seed.users) {
    if (db.users.some((u) => u.id === user.id || u.email === user.email)) continue;
    db.users.push(user);
    db.passwords[user.id] = seed.passwords[user.id];
  }
  return db;
}

let current: Db | null = null;

/** In-memory mock database, persisted to localStorage so demo data survives reloads. */
export function getDb(): Db {
  current ??= load();
  return current;
}

export function saveDb(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getDb()));
  } catch {
    // Storage full or unavailable; data stays in memory for this session.
  }
}

export function resetDb(): void {
  current = createSeed();
  saveDb();
}

export const newId = (prefix: string): string => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
