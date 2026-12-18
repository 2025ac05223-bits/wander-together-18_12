export type Visibility = 'PUBLIC' | 'CONNECTIONS' | 'PRIVATE';
export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Oceania'
  | 'Antarctica';

export interface Place {
  id: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
  continent: Continent;
  lat: number;
  lng: number;
}

export interface Money {
  /** Minor units (e.g. paise / cents). */
  amount: number;
  currency: string;
}

export type Budget = 'BUDGET' | 'MID' | 'LUXURY';
export type Pace = 'RELAXED' | 'BALANCED' | 'PACKED';

export const PRIVACY_FIELDS = [
  'bio',
  'homeCity',
  'languages',
  'interests',
  'travelStyle',
  'age',
  'upcomingPlans',
  'portfolio',
] as const;
export type PrivacyField = (typeof PRIVACY_FIELDS)[number];

export interface UpcomingPlan {
  placeId: string;
  from: string;
  to: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  homeCity: string;
  languages: string[];
  interests: string[];
  travelStyle: { budget: Budget; pace: Pace };
  birthYear: number;
  emailVerified: boolean;
  phoneVerified: boolean;
  upcomingPlans: UpcomingPlan[];
  privacy: Record<PrivacyField, Visibility>;
  createdAt: string;
}

export type Relation = 'SELF' | 'CONNECTED' | 'PENDING_OUT' | 'PENDING_IN' | 'NONE';

/** A user as seen by another user, after privacy filtering. */
export interface PublicProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  bio?: string;
  homeCity?: string;
  languages?: string[];
  interests?: string[];
  travelStyle?: User['travelStyle'];
  ageRange?: string;
  upcomingPlans?: UpcomingPlan[];
  relation: Relation;
  connectionId?: string;
}

export type UserSummary = Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;

export type TripRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type TripStatus = 'PLANNING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';

export interface Trip {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  coverImageUrl: string;
  destinations: Place[];
  startDate: string;
  endDate: string;
  visibility: 'PRIVATE' | 'PUBLIC';
  openToJoin: boolean;
  maxMembers: number;
  status: TripStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TripMember {
  tripId: string;
  userId: string;
  role: TripRole;
  joinedAt: string;
  hiddenFromPortfolio: boolean;
}

export interface TripInvite {
  id: string;
  tripId: string;
  code: string;
  role: Exclude<TripRole, 'OWNER'>;
  expiresAt: string;
  revokedAt: string | null;
  createdBy: string;
}

export interface JoinRequest {
  id: string;
  tripId: string;
  userId: string;
  message: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED';
  createdAt: string;
}

export const ITINERARY_TYPES = ['ACTIVITY', 'STAY', 'TRANSPORT', 'FOOD', 'NOTE'] as const;
export type ItineraryType = (typeof ITINERARY_TYPES)[number];

export interface ItineraryItem {
  id: string;
  tripId: string;
  day: string;
  order: number;
  type: ItineraryType;
  title: string;
  startTime: string | null;
  place: Place | null;
  cost: Money | null;
  url: string | null;
  notes: string;
  createdBy: string;
  updatedAt: string;
}

export interface Connection {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  message: string;
  createdAt: string;
}

export interface Thread {
  id: string;
  type: 'DIRECT' | 'TRIP';
  tripId: string | null;
  participantIds: string[];
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface Block {
  blockerId: string;
  blockedId: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: 'USER' | 'TRIP' | 'MESSAGE';
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface Photo {
  id: string;
  url: string;
  caption: string;
}

export interface Journey {
  id: string;
  userId: string;
  tripId: string | null;
  title: string;
  startDate: string;
  endDate: string;
  places: Place[];
  story: string;
  photos: Photo[];
  visibility: Visibility;
  createdAt: string;
}

export interface PortfolioStats {
  journeys: number;
  countries: number;
  cities: number;
  continents: number;
  totalDays: number;
  distanceKm: number;
  mostVisitedCountry: string | null;
}

// API response shapes

export interface AuthResponse {
  token: string;
  user: User;
}

export interface TripListItem extends Trip {
  role: TripRole;
  memberCount: number;
}

export interface TripDetail {
  trip: Trip;
  myRole: TripRole | null;
  members: (TripMember & { user: UserSummary })[];
  invites: TripInvite[];
  joinRequests: (JoinRequest & { user: UserSummary })[];
  myJoinRequest: JoinRequest | null;
}

export interface PublicTrip extends Trip {
  owner: UserSummary;
  memberCount: number;
}

export type ConnectionWithUser = Connection & { other: UserSummary };

export interface ConnectionsResponse {
  accepted: ConnectionWithUser[];
  incoming: ConnectionWithUser[];
  outgoing: ConnectionWithUser[];
}

export interface ThreadListItem extends Thread {
  others: UserSummary[];
  lastMessage: Message | null;
}

export interface TravellerMatch {
  profile: PublicProfile;
  score: number;
  sharedInterests: string[];
  overlappingPlans: UpcomingPlan[];
}

export interface UserPage {
  profile: PublicProfile;
  journeys: Journey[] | null;
  stats: PortfolioStats | null;
}
