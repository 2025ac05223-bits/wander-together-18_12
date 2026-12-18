# Wander Together

A React web app for planning trips together, finding fellow travellers, and building a personal travel portfolio. See [SPEC.md](./SPEC.md) for the full product specification.

**Live demo:** https://wandertogetherindecember.vercel.app (deployed on Vercel; `vercel.json` rewrites all routes to the single-page app).

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

The app ships with a **mock API** ([MSW](https://mswjs.io)) and seeded demo data, so no backend is needed. Log in with one of the demo accounts on the login page. All demo accounts use the password `password`:

| Account | Persona |
| --- | --- |
| `priya@example.com` | Group organiser who owns the Goa trip and has a pending connection request |
| `arjun@example.com` | Solo explorer who hosts an open Manali trek |
| `sara@example.com` | Memory keeper with a multi-continent portfolio |
| `guest@example.com` | Brand-new traveller with no trips, connections or journeys (shows the empty, first-run experience) |

Demo data is stored in `localStorage`. You can reset it from **Settings → Reset demo data**.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm test` | Run unit and API tests (Vitest) |
| `npm run typecheck` | Run TypeScript only |
| `npm run lint` | Lint with oxlint |

To run against a real backend instead of the mock API, set `VITE_API_MOCKS=false` and serve the API at `/api/v1`.

## Tech stack

React 18 + TypeScript, Vite, React Router 6, TanStack Query, Zustand, React Hook Form + Zod, Tailwind CSS 4, Leaflet / react-leaflet, date-fns, MSW, Vitest + Testing Library.

## Project structure

```text
src/
  app/          router and route guards
  components/   shared UI (layout, map, form controls)
  features/     auth, dashboard, trips, discover, connections, messages, portfolio, settings
  lib/          API client, auth/theme stores, domain logic, shared Zod schemas, place catalogue
  mocks/        MSW handlers, seed data, and the localStorage-backed mock database
  pages/        landing and 404
  styles/       Tailwind theme (light and dark)
```

## Scope (MVP, spec §9)

This build implements the MVP features:

- **Trips:** create, edit, and delete trips; manage members and roles; use invite links; handle join requests; build a day-by-day itinerary with a map, costs, and reordering; mark trips complete.
- **Discover:** filter and rank traveller matches, browse open public trips, connect with travellers, send direct messages, block and report users, and control the privacy of each profile field.
- **Portfolio:** see trips added automatically when they're completed, add past journeys, view the world map, timeline, stats, and photos, and share a public `/u/:username` page.

Polls, expenses, checklists, and trip chat (v1.1) have routes with placeholder pages. Chat and the itinerary poll for updates instead of using WebSockets.
