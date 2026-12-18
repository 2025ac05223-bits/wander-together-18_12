import { addDays, format } from 'date-fns';
import { placeById } from '@/lib/places';
import type {
  Block,
  Connection,
  ItineraryItem,
  JoinRequest,
  Journey,
  Message,
  Place,
  PrivacyField,
  Report,
  Thread,
  Trip,
  TripInvite,
  TripMember,
  User,
  Visibility,
} from '@/types';

export interface Db {
  users: User[];
  passwords: Record<string, string>;
  trips: Trip[];
  members: TripMember[];
  invites: TripInvite[];
  joinRequests: JoinRequest[];
  items: ItineraryItem[];
  connections: Connection[];
  threads: Thread[];
  messages: Message[];
  blocks: Block[];
  reports: Report[];
  journeys: Journey[];
}

export const DEMO_PASSWORD = 'password';

const place = (id: string): Place => {
  const p = placeById(id);
  if (!p) throw new Error(`Unknown seed place ${id}`);
  return p;
};

const defaultPrivacy: Record<PrivacyField, Visibility> = {
  bio: 'PUBLIC',
  homeCity: 'PUBLIC',
  languages: 'PUBLIC',
  interests: 'PUBLIC',
  travelStyle: 'PUBLIC',
  age: 'CONNECTIONS',
  upcomingPlans: 'PUBLIC',
  portfolio: 'PUBLIC',
};

/** Builds demo data with dates relative to `now`, so the demo never goes stale. */
export function createSeed(now = new Date()): Db {
  const d = (offset: number) => format(addDays(now, offset), 'yyyy-MM-dd');
  const ts = (offset: number) => addDays(now, offset).toISOString();

  const user = (u: Omit<User, 'avatarUrl' | 'emailVerified' | 'phoneVerified' | 'createdAt' | 'privacy'> & Partial<User>): User => ({
    avatarUrl: '',
    emailVerified: true,
    phoneVerified: false,
    createdAt: ts(-800),
    privacy: { ...defaultPrivacy, ...u.privacy },
    ...u,
  });

  const users: User[] = [
    user({
      id: 'u-priya', email: 'priya@example.com', username: 'priya', displayName: 'Priya Sharma',
      bio: 'Group-trip organiser. Spreadsheets are my love language.', homeCity: 'Bengaluru',
      languages: ['English', 'Hindi', 'Kannada'], interests: ['food', 'hiking', 'photography', 'beaches'],
      travelStyle: { budget: 'MID', pace: 'BALANCED' }, birthYear: 1994, phoneVerified: true,
      upcomingPlans: [{ placeId: 'goa', from: d(30), to: d(34) }, { placeId: 'lisbon', from: d(120), to: d(128) }],
    }),
    user({
      id: 'u-arjun', email: 'arjun@example.com', username: 'arjun', displayName: 'Arjun Mehta',
      bio: 'Solo backpacker chasing mountains and street food.', homeCity: 'Mumbai',
      languages: ['English', 'Hindi', 'Marathi'], interests: ['hiking', 'photography', 'history', 'street food'],
      travelStyle: { budget: 'BUDGET', pace: 'PACKED' }, birthYear: 1998,
      upcomingPlans: [{ placeId: 'manali', from: d(40), to: d(46) }, { placeId: 'tokyo', from: d(90), to: d(96) }, { placeId: 'kyoto', from: d(95), to: d(102) }],
    }),
    user({
      id: 'u-sara', email: 'sara@example.com', username: 'sara', displayName: 'Sara Thomas',
      bio: 'Collecting stamps, stories and sunsets.', homeCity: 'Kochi',
      languages: ['English', 'Malayalam', 'French'], interests: ['photography', 'museums', 'food', 'history'],
      travelStyle: { budget: 'MID', pace: 'RELAXED' }, birthYear: 1990, phoneVerified: true,
      upcomingPlans: [{ placeId: 'lisbon', from: d(122), to: d(130) }],
    }),
    user({
      id: 'u-kenji', email: 'kenji@example.com', username: 'kenji', displayName: 'Kenji Watanabe',
      bio: 'Temple hopper and ramen critic. Happy to show people around Japan.', homeCity: 'Osaka',
      languages: ['Japanese', 'English'], interests: ['history', 'temples', 'food', 'photography'],
      travelStyle: { budget: 'MID', pace: 'BALANCED' }, birthYear: 1987,
      upcomingPlans: [{ placeId: 'tokyo', from: d(90), to: d(94) }, { placeId: 'kyoto', from: d(95), to: d(100) }],
    }),
    user({
      id: 'u-lena', email: 'lena@example.com', username: 'lena', displayName: 'Lena Fischer',
      bio: 'Diver, yogi, perpetual beach bum.', homeCity: 'Berlin',
      languages: ['German', 'English', 'Spanish'], interests: ['diving', 'beaches', 'yoga', 'hiking'],
      travelStyle: { budget: 'BUDGET', pace: 'RELAXED' }, birthYear: 2000,
      upcomingPlans: [{ placeId: 'goa', from: d(31), to: d(38) }, { placeId: 'bali', from: d(60), to: d(75) }],
      privacy: { ...defaultPrivacy, age: 'PRIVATE' },
    }),
    user({
      id: 'u-maya', email: 'maya@example.com', username: 'maya', displayName: 'Maya Rodriguez',
      bio: 'Art, wine and late dinners. Connections get my secret restaurant list.', homeCity: 'Barcelona',
      languages: ['Spanish', 'English', 'Portuguese'], interests: ['art', 'museums', 'nightlife', 'food'],
      travelStyle: { budget: 'LUXURY', pace: 'BALANCED' }, birthYear: 1985,
      upcomingPlans: [{ placeId: 'lisbon', from: d(118), to: d(124) }],
      privacy: { ...defaultPrivacy, bio: 'CONNECTIONS', upcomingPlans: 'CONNECTIONS' },
    }),
    user({
      id: 'u-guest', email: 'guest@example.com', username: 'guest', displayName: 'Guest Traveller',
      bio: '', homeCity: '', languages: ['English'], interests: [],
      travelStyle: { budget: 'MID', pace: 'BALANCED' }, birthYear: 1995, emailVerified: false,
      upcomingPlans: [], createdAt: ts(0),
    }),
  ];

  const trip = (t: Omit<Trip, 'createdAt' | 'updatedAt' | 'coverImageUrl' | 'status'> & Partial<Trip>): Trip => ({
    coverImageUrl: '',
    status: 'PLANNING',
    createdAt: ts(-20),
    updatedAt: ts(-2),
    ...t,
  });

  const trips: Trip[] = [
    trip({
      id: 't-goa', ownerId: 'u-priya', title: 'Goa Monsoon Getaway',
      description: 'Five lazy days of beaches, waterfalls and fish thalis with the college gang.',
      destinations: [place('goa')], startDate: d(30), endDate: d(34), visibility: 'PRIVATE', openToJoin: false, maxMembers: 6,
    }),
    trip({
      id: 't-japan', ownerId: 'u-kenji', title: 'Japan in Spring: Tokyo → Kyoto',
      description: 'Cherry blossoms, temples and too much ramen. Looking for 2–3 easy-going travellers.',
      destinations: [place('tokyo'), place('kyoto')], startDate: d(90), endDate: d(100), visibility: 'PUBLIC', openToJoin: true, maxMembers: 5,
    }),
    trip({
      id: 't-manali', ownerId: 'u-arjun', title: 'Himalayan Trek – Manali',
      description: 'Hampta Pass trek on a budget. Moderate fitness needed.',
      destinations: [place('manali')], startDate: d(40), endDate: d(46), visibility: 'PUBLIC', openToJoin: true, maxMembers: 8,
    }),
    trip({
      id: 't-lisbon', ownerId: 'u-maya', title: 'Lisbon Food & Fado',
      description: 'Pastéis, petiscos and fado nights in Alfama.',
      destinations: [place('lisbon')], startDate: d(118), endDate: d(124), visibility: 'PUBLIC', openToJoin: true, maxMembers: 6,
    }),
    trip({
      id: 't-rajasthan', ownerId: 'u-priya', title: 'Rajasthan Road Trip',
      description: 'Forts, palaces and desert sunsets.',
      destinations: [place('jaipur'), place('udaipur')], startDate: d(-200), endDate: d(-192), visibility: 'PRIVATE', openToJoin: false, maxMembers: 6,
      createdAt: ts(-260),
    }),
  ];

  const member = (tripId: string, userId: string, role: TripMember['role']): TripMember => ({
    tripId, userId, role, joinedAt: ts(-15), hiddenFromPortfolio: false,
  });
  const members: TripMember[] = [
    member('t-goa', 'u-priya', 'OWNER'),
    member('t-goa', 'u-sara', 'EDITOR'),
    member('t-japan', 'u-kenji', 'OWNER'),
    member('t-manali', 'u-arjun', 'OWNER'),
    member('t-manali', 'u-lena', 'EDITOR'),
    member('t-lisbon', 'u-maya', 'OWNER'),
    member('t-rajasthan', 'u-priya', 'OWNER'),
    member('t-rajasthan', 'u-sara', 'EDITOR'),
  ];

  let order = 0;
  const item = (tripId: string, day: string, type: ItineraryItem['type'], title: string, extra: Partial<ItineraryItem> = {}): ItineraryItem => ({
    id: `i-${tripId}-${order}`, tripId, day, order: order++, type, title, startTime: null, place: null, cost: null,
    url: null, notes: '', createdBy: 'u-priya', updatedAt: ts(-3), ...extra,
  });
  const items: ItineraryItem[] = [
    item('t-goa', d(30), 'TRANSPORT', 'Flight BLR → GOI', { startTime: '07:30', cost: { amount: 450000, currency: 'INR' } }),
    item('t-goa', d(30), 'STAY', 'Beach huts in Palolem', { place: { ...place('goa'), name: 'Palolem Beach', lat: 15.0100, lng: 74.0232 }, cost: { amount: 1200000, currency: 'INR' }, notes: '4 nights, 3 huts' }),
    item('t-goa', d(31), 'ACTIVITY', 'Dudhsagar Falls jeep safari', { startTime: '08:00', place: { ...place('goa'), name: 'Dudhsagar Falls', lat: 15.3144, lng: 74.3143 } }),
    item('t-goa', d(31), 'FOOD', 'Fish thali at Ritz Classic', { startTime: '13:30', place: { ...place('goa'), name: 'Ritz Classic, Panaji', lat: 15.4989, lng: 73.8278 } }),
    item('t-goa', d(32), 'ACTIVITY', 'Fontainhas heritage walk', { startTime: '17:00', place: { ...place('goa'), name: 'Fontainhas', lat: 15.4969, lng: 73.8336 }, createdBy: 'u-sara' }),
    item('t-japan', d(90), 'STAY', 'Hotel in Shinjuku', { place: place('tokyo'), createdBy: 'u-kenji' }),
    item('t-japan', d(91), 'ACTIVITY', 'Senso-ji at sunrise', { startTime: '06:00', place: { ...place('tokyo'), name: 'Senso-ji', lat: 35.7148, lng: 139.7967 }, createdBy: 'u-kenji' }),
    item('t-japan', d(95), 'TRANSPORT', 'Shinkansen to Kyoto', { startTime: '10:00', createdBy: 'u-kenji' }),
    item('t-rajasthan', d(-200), 'STAY', 'Haveli in Jaipur', { place: place('jaipur') }),
    item('t-rajasthan', d(-196), 'ACTIVITY', 'City Palace, Udaipur', { place: place('udaipur') }),
  ];

  const connections: Connection[] = [
    { id: 'c-1', requesterId: 'u-priya', addresseeId: 'u-sara', status: 'ACCEPTED', message: '', createdAt: ts(-300) },
    { id: 'c-2', requesterId: 'u-arjun', addresseeId: 'u-priya', status: 'PENDING', message: 'Saw you love hiking too — planning anything in the Himalayas?', createdAt: ts(-1) },
    { id: 'c-3', requesterId: 'u-lena', addresseeId: 'u-arjun', status: 'ACCEPTED', message: '', createdAt: ts(-40) },
  ];

  const threads: Thread[] = [{ id: 'th-1', type: 'DIRECT', tripId: null, participantIds: ['u-priya', 'u-sara'] }];
  const messages: Message[] = [
    { id: 'm-1', threadId: 'th-1', senderId: 'u-sara', body: 'Did you book the Palolem huts yet?', createdAt: ts(-2) },
    { id: 'm-2', threadId: 'th-1', senderId: 'u-priya', body: 'Yes! 3 huts, 4 nights. Added to the itinerary.', createdAt: ts(-2) },
    { id: 'm-3', threadId: 'th-1', senderId: 'u-sara', body: 'Legend. I’ll sort the Dudhsagar jeep.', createdAt: ts(-1) },
  ];

  const photo = (seed: string, caption: string) => ({ id: `p-${seed}`, url: `https://picsum.photos/seed/${seed}/800/533`, caption });
  const journey = (j: Omit<Journey, 'createdAt' | 'visibility' | 'photos' | 'story'> & Partial<Journey>): Journey => ({
    createdAt: ts(-100), visibility: 'PUBLIC', photos: [], story: '', ...j,
  });
  const journeys: Journey[] = [
    journey({
      id: 'j-priya-raj', userId: 'u-priya', tripId: 't-rajasthan', title: 'Rajasthan Road Trip',
      startDate: d(-200), endDate: d(-192), places: [place('jaipur'), place('udaipur')],
      story: 'Forts, palaces and desert sunsets with Sara.', photos: [photo('amber-fort', 'Amber Fort at dawn'), photo('lake-pichola', 'Lake Pichola')],
    }),
    journey({
      id: 'j-priya-kerala', userId: 'u-priya', tripId: null, title: 'Kerala Backwaters',
      startDate: d(-400), endDate: d(-395), places: [place('kerala')], story: 'Houseboat, toddy and the slowest, best week.',
      photos: [photo('backwaters', 'Houseboat at sunset')],
    }),
    journey({
      id: 'j-priya-bkk', userId: 'u-priya', tripId: null, title: 'Bangkok Long Weekend',
      startDate: d(-600), endDate: d(-597), places: [place('bangkok')], visibility: 'CONNECTIONS',
    }),
    journey({
      id: 'j-sara-raj', userId: 'u-sara', tripId: 't-rajasthan', title: 'Rajasthan Road Trip',
      startDate: d(-200), endDate: d(-192), places: [place('jaipur'), place('udaipur')],
    }),
    journey({
      id: 'j-sara-eu', userId: 'u-sara', tripId: null, title: 'Paris & Barcelona',
      startDate: d(-300), endDate: d(-290), places: [place('paris'), place('barcelona')],
      story: 'Museums by day, tapas by night.', photos: [photo('louvre', 'The Louvre'), photo('sagrada', 'Sagrada Família')],
    }),
    journey({
      id: 'j-sara-ice', userId: 'u-sara', tripId: null, title: 'Iceland Ring Road',
      startDate: d(-500), endDate: d(-490), places: [place('reykjavik')], photos: [photo('iceland', 'Black sand beach')],
    }),
    journey({
      id: 'j-sara-cpt', userId: 'u-sara', tripId: null, title: 'Cape Town & the Cape',
      startDate: d(-700), endDate: d(-690), places: [place('capetown')],
    }),
    journey({
      id: 'j-kenji-nyc', userId: 'u-kenji', tripId: null, title: 'New York in the Fall',
      startDate: d(-250), endDate: d(-243), places: [place('newyork')],
    }),
  ];

  return {
    users,
    passwords: Object.fromEntries(users.map((u) => [u.id, DEMO_PASSWORD])),
    trips,
    members,
    invites: [],
    joinRequests: [],
    items,
    connections,
    threads,
    messages,
    blocks: [],
    reports: [],
    journeys,
  };
}
