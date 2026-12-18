# Wander Together — Product & Technical Specification

| Field | Value |
| --- | --- |
| Product | Wander Together |
| Type | Responsive web application (React SPA) |
| Status | Draft v1.0 |
| Date | 2026-12-18 |

---

## 1. Overview

Wander Together is a social travel platform where people:

1. **Plan trips collaboratively** with friends or new travel companions.
2. **Find and connect with other travellers** who share their destinations, dates, and interests.
3. **Build a personal travel portfolio** that records every journey they take.

These three scenarios feed into each other. Travellers meet through discovery, plan a trip together, and the completed trip becomes an entry in each member's portfolio. That portfolio then helps them find more compatible travellers.

### 1.1 Goals

- Give a group one shared place for trip planning, replacing scattered chats, spreadsheets, and documents.
- Help solo travellers find compatible companions safely.
- Give every user a visual, shareable record of where they have been.

### 1.2 Non-goals (v1)

- Booking flights, hotels, or activities directly. v1 provides external links only.
- Payment processing or bill settlement between users. v1 tracks expenses but does not move money.
- Native mobile apps. v1 is a responsive web app.
- Real-time location sharing.

---

## 2. Personas

| Persona | Description | Primary needs |
| --- | --- | --- |
| **Group Organiser (Priya)** | Plans an annual trip with 4–6 friends | Shared itinerary, voting on options, expense tracking |
| **Solo Explorer (Arjun)** | Travels alone, open to meeting people | Find people going to the same place at the same time, safety |
| **Memory Keeper (Sara)** | Travels often and wants a record of it | Map of visited places, photos, stats, a shareable profile |

---

## 3. User Scenarios

### 3.1 Scenario A — Plan Trips Collaboratively

> *As a group organiser, I want to create a trip, invite people, and build the itinerary together so that everyone stays aligned.*

**Flow**

1. A user creates a trip with a title, one or more destinations, a date range, and a cover image.
2. The user invites members by email, username, or a shareable invite link.
3. Members co-edit a day-by-day itinerary of activities, stays, and transport.
4. Members propose options, such as two different hotels, and **vote** on them.
5. Members add a shared **packing checklist** and **expenses**, and the app shows a "who owes whom" summary.
6. Members discuss the trip in a **trip chat** or in comments on individual items.
7. After the end date, the trip is marked **Completed** and added to each member's portfolio.

**Functional requirements**

| ID | Requirement | Priority |
| --- | --- | --- |
| A-1 | Create, edit, and delete a trip (title, description, destinations, start/end date, cover image, visibility) | Must |
| A-2 | Invite members via email, username, or an expiring invite link | Must |
| A-3 | Assign roles: **Owner**, **Editor**, and **Viewer** | Must |
| A-4 | Create, edit, delete, and reorder itinerary items by day using drag and drop | Must |
| A-5 | Give each itinerary item a type (activity, stay, transport, food, note), time, location, cost, link, and notes | Must |
| A-6 | Show itinerary items with locations on an interactive map | Must |
| A-7 | Create polls with multiple options; members can vote once and change their vote | Should |
| A-8 | Record shared expenses with payer, amount, currency, and split method (equal or custom), then show balances | Should |
| A-9 | Use shared checklists with an assignee for each item | Should |
| A-10 | Provide a trip chat and comments on each itinerary item | Should |
| A-11 | Show collaborators' edits in real time without a refresh | Should |
| A-12 | Keep an activity log of who changed what and when | Could |
| A-13 | Export the itinerary to PDF or ICS calendar files | Could |
| A-14 | Duplicate a public trip as a template | Could |

**Acceptance criteria (examples)**

- When an Editor adds an itinerary item, other online members see it within 2 seconds.
- Viewers cannot edit itinerary items, polls, checklists, or expenses. The UI hides edit controls, and the API returns `403`.
- An invite link stops working after its expiry date or after the Owner revokes it.
- Expense balances always sum to zero across members.

---

### 3.2 Scenario B — Find and Connect with Other Travellers

> *As a solo explorer, I want to find people travelling to the same place at the same time so that I can meet up or join their trip.*

**Flow**

1. A user completes a traveller profile with bio, home city, languages, interests, travel style, and upcoming destinations.
2. The user searches or browses travellers and public trips using filters.
3. The user views another traveller's profile and portfolio highlights.
4. The user sends a **connection request** with an optional message.
5. After the request is accepted, the users can **direct message** each other and invite each other to trips.
6. A user can request to **join a public trip**, and the trip Owner can approve or decline.

**Functional requirements**

| ID | Requirement | Priority |
| --- | --- | --- |
| B-1 | Let users create and edit a traveller profile with avatar, bio, home city, languages, interests (tags), travel style (budget/mid/luxury, pace), and upcoming plans | Must |
| B-2 | Search travellers by destination, overlapping dates, interests, languages, age range, and travel style | Must |
| B-3 | Browse public trips that are open to new members, filtered by destination and date | Must |
| B-4 | Send, accept, decline, and withdraw connection requests | Must |
| B-5 | Allow 1:1 direct messaging only between connected users | Must |
| B-6 | Let users request to join a public trip, with Owner approval | Must |
| B-7 | Rank suggested matches by destination and date overlap plus shared interests | Should |
| B-8 | Let users block and report others; blocked users cannot see or contact the blocker | Must |
| B-9 | Show profile verification badges for verified email and verified phone | Should |
| B-10 | Provide per-field profile privacy settings: Public, Connections only, or Private | Must |
| B-11 | Send notifications in the app and by email for requests, messages, and trip invites | Should |

**Acceptance criteria (examples)**

- Search results never include users who have blocked the searcher or whom the searcher has blocked.
- Fields marked "Private" never appear in API responses for other users.
- Users who are not connected cannot open a direct-message thread with each other.

---

### 3.3 Scenario C — Personal Travel Portfolio

> *As a memory keeper, I want every journey recorded in one place, with a map, photos, and stats, so that I can relive and share my travels.*

**Flow**

1. Completed trips are added to the user's portfolio automatically. Users can also add **past journeys** manually.
2. Each journey includes destinations, dates, photos, a short story or journal, and highlights.
3. The portfolio shows a **world map** of visited places, a **timeline**, and **stats**.
4. The user chooses portfolio visibility and can share a public portfolio URL.

**Functional requirements**

| ID | Requirement | Priority |
| --- | --- | --- |
| C-1 | Add completed trips to the portfolio automatically, with each member able to hide or remove them | Must |
| C-2 | Let users add, edit, and delete past journeys manually, including title, places, dates, and notes | Must |
| C-3 | Support photo uploads for each journey, with captions and an optional location tag | Must |
| C-4 | Show an interactive world map with visited countries shaded and places pinned | Must |
| C-5 | Show a chronological timeline of journeys | Must |
| C-6 | Show stats for countries, cities, continents, total trip days, estimated distance travelled, and most-visited country | Should |
| C-7 | Support a journal for each journey using rich text with headings, lists, and images | Should |
| C-8 | Show achievement badges, such as "5 countries" or "First solo trip" | Could |
| C-9 | Provide a public portfolio page at `/u/:username` that respects privacy settings | Must |
| C-10 | Keep a wishlist of places the user wants to visit and show them on the map in a different style | Could |
| C-11 | Let users download their portfolio data as JSON or ZIP with photos | Could |

**Acceptance criteria (examples)**

- After a trip passes its end date, it appears in every non-hidden member's portfolio within 24 hours, or immediately if the Owner marks it complete.
- Visited-country count equals the number of distinct countries across all non-hidden journeys.
- A private portfolio returns `404` to anyone except its owner.

---

## 4. Information Architecture

### 4.1 Routes

| Route | Page | Auth |
| --- | --- | --- |
| `/` | Landing page for logged-out users, or a dashboard for logged-in users | Public / Auth |
| `/login`, `/signup`, `/forgot-password` | Authentication | Public |
| `/dashboard` | Upcoming trips, requests, suggestions, and recent activity | Auth |
| `/trips` | My trips, with Upcoming, Ongoing, and Past tabs | Auth |
| `/trips/new` | Create trip | Auth |
| `/trips/:tripId` | Trip overview | Member / Public |
| `/trips/:tripId/itinerary` | Day-by-day itinerary and map | Member |
| `/trips/:tripId/polls` | Polls | Member |
| `/trips/:tripId/expenses` | Expenses and balances | Member |
| `/trips/:tripId/checklist` | Checklists | Member |
| `/trips/:tripId/chat` | Trip chat | Member |
| `/trips/:tripId/settings` | Members, roles, invites, and visibility | Owner |
| `/join/:inviteCode` | Accept a trip invite | Auth |
| `/discover` | Find travellers and public trips | Auth |
| `/connections` | Connections and pending requests | Auth |
| `/messages`, `/messages/:threadId` | Direct messages | Auth |
| `/portfolio` | Own portfolio editor | Auth |
| `/portfolio/journeys/:journeyId` | Journey detail | Owner / Visibility |
| `/u/:username` | Public profile and portfolio | Visibility |
| `/settings` | Account, privacy, notifications, and blocked users | Auth |
| `*` | 404 | Public |

### 4.2 Primary navigation

Top navigation on desktop and bottom tab bar on mobile: **Dashboard · Trips · Discover · Messages · Portfolio**. A notification bell and avatar menu provide access to Profile, Settings, and Log out.

---

## 5. Data Model

```text
User
  id, email, username, displayName, avatarUrl, bio, homeCity,
  languages[], interests[], travelStyle{budget, pace},
  dateOfBirth, emailVerified, phoneVerified,
  privacy{field -> PUBLIC|CONNECTIONS|PRIVATE}, createdAt

Trip
  id, ownerId, title, description, coverImageUrl,
  destinations[Place], startDate, endDate,
  visibility (PRIVATE|PUBLIC), openToJoin (bool), maxMembers,
  status (PLANNING|ONGOING|COMPLETED|CANCELLED), createdAt, updatedAt

TripMember
  tripId, userId, role (OWNER|EDITOR|VIEWER), joinedAt, hiddenFromPortfolio

TripInvite
  id, tripId, code, invitedEmail?, role, expiresAt, revokedAt, createdBy

JoinRequest
  id, tripId, userId, message, status (PENDING|APPROVED|DECLINED), createdAt

ItineraryItem
  id, tripId, day (date), order, type (ACTIVITY|STAY|TRANSPORT|FOOD|NOTE),
  title, startTime?, endTime?, place?: Place, cost?: Money, url?, notes,
  createdBy, updatedAt

Poll
  id, tripId, question, options[{id, label}], closesAt?, createdBy
PollVote
  pollId, optionId, userId

Expense
  id, tripId, paidBy, amount: Money, description, date,
  splits[{userId, share}]

ChecklistItem
  id, tripId, text, assigneeId?, done, order

Message
  id, threadId, senderId, body, attachments[], createdAt, readBy[]
Thread
  id, type (TRIP|DIRECT), tripId?, participantIds[]

Comment
  id, targetType (ITINERARY_ITEM|JOURNEY), targetId, authorId, body, createdAt

Connection
  id, requesterId, addresseeId, status (PENDING|ACCEPTED|DECLINED), message, createdAt

Block / Report
  blockerId, blockedId | reporterId, targetType, targetId, reason, createdAt

Journey (portfolio entry)
  id, userId, tripId?, title, startDate, endDate, places[Place],
  story (rich text JSON), coverPhotoId, visibility, createdAt

Photo
  id, ownerId, journeyId?, tripId?, url, thumbUrl, caption, place?: Place, takenAt

WishlistPlace
  id, userId, place: Place, note

Notification
  id, userId, type, payload, readAt, createdAt

Place  = { name, placeId, lat, lng, city, countryCode, continent }
Money  = { amount (minor units, integer), currency (ISO 4217) }
```

---

## 6. Technical Architecture

### 6.1 Frontend stack

| Concern | Choice |
| --- | --- |
| Framework | **React 18** with **TypeScript** |
| Build tool | **Vite** |
| Routing | **React Router v6** using data routers and lazy-loaded routes |
| Server state | **TanStack Query** |
| Client state | React Context and **Zustand** for small global UI state |
| Forms and validation | **React Hook Form** and **Zod**, with schemas shared with the API |
| Styling | **Tailwind CSS** with **shadcn/ui** (Radix primitives) for accessible components |
| Maps | **Leaflet / react-leaflet** with OpenStreetMap tiles; Mapbox can be added later |
| Drag and drop | **dnd-kit** for itinerary reordering |
| Rich text | **TipTap** for journey journals |
| Real-time | **Socket.IO client** for chat, presence, and live itinerary updates |
| Dates | **date-fns** |
| Charts | **Recharts** for portfolio stats |
| i18n | **react-i18next**, with English in v1 |
| Testing | **Vitest**, **React Testing Library**, **MSW** for API mocking, and **Playwright** for E2E tests |
| Quality | ESLint, Prettier, TypeScript strict mode, and Husky + lint-staged |

### 6.2 Backend (reference)

The spec focuses on the React frontend. The frontend expects the following backend capabilities:

- **API**: REST/JSON at `/api/v1` built with Node.js and Express or NestJS, plus OpenAPI documentation.
- **Database**: PostgreSQL with PostGIS for geographic queries, accessed through Prisma ORM.
- **Real-time**: Socket.IO server with Redis adapter.
- **Auth**: Email/password and Google OAuth; JWT access token in memory plus an HTTP-only refresh-token cookie.
- **Storage**: S3-compatible object storage for photos, using pre-signed uploads and generated thumbnails.
- **Email**: Transactional email provider for invites and notifications.

A **mock API using MSW** will be provided so the frontend can be developed and demonstrated without the backend.

### 6.3 Key API endpoints

```text
POST   /auth/signup | /auth/login | /auth/refresh | /auth/logout
GET    /me                      PATCH /me
GET    /users/:username

GET    /trips?status=           POST  /trips
GET    /trips/:id               PATCH /trips/:id      DELETE /trips/:id
GET    /trips/:id/members       PATCH /trips/:id/members/:userId   DELETE ...
POST   /trips/:id/invites       POST  /invites/:code/accept
POST   /trips/:id/join-requests PATCH /trips/:id/join-requests/:reqId
CRUD   /trips/:id/itinerary-items    (+ PATCH /reorder)
CRUD   /trips/:id/polls         POST  /polls/:id/votes
CRUD   /trips/:id/expenses      GET   /trips/:id/balances
CRUD   /trips/:id/checklist-items

GET    /discover/travellers?destination=&from=&to=&interests=&languages=&style=
GET    /discover/trips?destination=&from=&to=
GET    /discover/suggestions
POST   /connections             PATCH /connections/:id   DELETE /connections/:id
GET    /threads                 GET   /threads/:id/messages   POST /threads/:id/messages
POST   /blocks                  POST  /reports

CRUD   /journeys                GET   /users/:username/portfolio
POST   /uploads/presign         CRUD  /photos
GET    /me/portfolio/stats      CRUD  /wishlist
GET    /notifications           PATCH /notifications/:id/read
```

**Socket events:** `trip:{id}:item.created|updated|deleted|reordered`, `trip:{id}:presence`, `thread:{id}:message`, `user:{id}:notification`.

### 6.4 Frontend folder structure

```text
src/
  app/            # router, providers, layout shells
  pages/          # route-level components (lazy loaded)
  features/
    auth/
    trips/        # itinerary, polls, expenses, checklist, members
    discover/
    connections/
    messages/
    portfolio/    # map, timeline, stats, journeys, photos
    notifications/
  components/     # shared UI (Button, Modal, Avatar, MapView, ...)
  lib/            # api client, socket, query client, utils
  hooks/
  types/          # shared Zod schemas & TS types
  mocks/          # MSW handlers + seed data
  styles/
tests/e2e/        # Playwright specs
```

---

## 7. UX and Design Guidelines

- **Tone:** warm, adventurous, and friendly.
- **Visual style:** clean cards, large imagery, generous whitespace, and a primary teal/ocean colour with a sunset-orange accent.
- **Responsive breakpoints:** mobile at 360 px and up, tablet at 768 px and up, and desktop at 1280 px and up.
- **Itinerary layout:** desktop uses a split view with the day list on the left and the map on the right; mobile uses list and map tabs.
- **Empty states:** every list has an illustrative empty state with a clear call to action, such as "Plan your first trip".
- **Loading:** use skeleton loaders and optimistic updates for votes, checklist items, and reordering.
- **Dark mode:** follow the system setting, with a manual toggle.

---

## 8. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| **Performance** | LCP < 2.5 s on a 4G connection; initial JS bundle < 200 KB gzipped through route-level code splitting; images lazy loaded in WebP or AVIF |
| **Accessibility** | Meet WCAG 2.1 AA; support full keyboard navigation; provide visible focus states; include alt text for photos; offer a list alternative to the map |
| **Security** | Apply OWASP Top 10 mitigations; validate all input on the server; sanitise rich text with DOMPurify; enforce authorisation on every trip and resource; rate-limit messaging and connection requests; use CSRF protection for cookie endpoints |
| **Privacy** | Enforce privacy settings on the server; strip EXIF GPS data unless the user opts in; never show exact age, only an age range; support account deletion and data export |
| **Safety** | Provide block and report features, a moderation queue, a first-meeting safety-tips banner in DMs, and verification badges |
| **Reliability** | Target 99.5% uptime; show an offline banner; queue chat messages while offline and retry them |
| **Browser support** | Support the latest 2 versions of Chrome, Edge, Firefox, and Safari, plus iOS Safari 16+ |
| **Observability** | Use frontend error tracking such as Sentry and privacy-friendly analytics |

---

## 9. Release Plan

| Phase | Scope |
| --- | --- |
| **MVP (v1.0)** | Auth; profiles; Trips (A-1–A-6); invites and roles; Discover (B-1–B-6, B-8, B-10); connections and DMs; Portfolio (C-1–C-5, C-9); mock API |
| **v1.1** | Polls, expenses, checklists, trip chat, real-time editing (A-7–A-11); notifications (B-11); match suggestions (B-7); portfolio stats and journals (C-6, C-7) |
| **v1.2** | Activity log, export and templates (A-12–A-14); badges, wishlist, and data export (C-8, C-10, C-11); verification (B-9) |

---

## 10. Success Metrics

- **Activation:** % of new users who create or join a trip within 7 days.
- **Collaboration:** average active editors per trip; % of trips with 2 or more members.
- **Connection:** connection-request acceptance rate; % of solo users who join a trip through Discover.
- **Portfolio:** average journeys per user; % of users with a public portfolio.
- **Retention:** 30-day and 90-day retention.

---

## 11. Open Questions

1. What is the minimum user age? The proposed minimum is 18 because of meet-up features.
2. Should public trips have a hard member cap, such as 12?
3. Should v1 include currency conversion for expenses or require one currency per trip?
4. Which map provider should be used long term: OSM/Leaflet or Mapbox, based on cost and styling?
5. What is the moderation approach: manual review only, or automated filtering for DMs?
