# TalkWise

**Learn together. Grow together.**

TalkWise is a peer-learning platform. Members list the topics they want to learn and the topics they can teach, find a helper through search or transparent rule-based matching, and run a learning session with real-time chat and optional voice or video calls. After the session both people leave feedback, and their progress is tracked over time.

Accounts use a **username and password only**. There is no email, phone number, OTP, social login or magic link anywhere in the product.

## Features

- Username/password registration and login, rate-limited, with generic error messages
- Four-step onboarding: profile, topics to learn, topics to teach (with skill level), languages and availability
- Topic catalogue, discovery with filters, and smart matching that shows its score breakdown, plus a waiting queue
- Learning requests (pending, accepted, declined, cancelled, expired) with atomic acceptance
- Real-time messaging: unread counts, read receipts, typing indicator, presence, search, pagination, retry for failed sends
- Sessions: start, complete, cancel, no-show, shared notes, live duration timer
- Voice and video calls through LiveKit: mute, camera, screen share, full screen, reconnection and device-error handling (no recording)
- Feedback (overall, helpfulness, communication; one per person per session), helper ratings and a progress page with a weekly chart
- Real-time notifications with per-type preferences
- Settings: availability, privacy (discoverable, online status), theme, blocked members, password change and account deletion
- Safety: blocking and reporting
- Administration: platform statistics, user suspension, report review, topic management and an audit log
- Light and dark themes, a responsive layout (sidebar on desktop, bottom navigation on mobile) and accessible components

## Tech stack

Next.js 16 (App Router, TypeScript strict) · Tailwind CSS v4 · Radix UI primitives with shadcn-style components · Lucide · React Hook Form and Zod · Supabase (Auth, Postgres, Row Level Security, Realtime, Storage) · LiveKit · Recharts · Vitest · Playwright.

## Quick start (local)

Requirements: Node 22, Docker (for the local Supabase stack).

```bash
npm install
```

```bash
npx supabase start
```

```bash
cp .env.example .env.local
```

Fill `.env.local` with the URL, anon key and service-role key printed by `npx supabase status`. LiveKit is optional.

```bash
npx supabase db reset
```

```bash
npm run dev
```

Open http://localhost:3000 and create an account. To give an account administrator access:

```bash
npm run make-admin -- <username>
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js development server, production build and server |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm run test:unit` | Pure unit tests (validation, formatting, redirects) |
| `npm run test:db` | Database security and workflow tests against the **local** Supabase stack |
| `npm run test:e2e` | Playwright two-member journey plus admin moderation |
| `npm run db:reset` / `db:types` | Re-apply migrations / regenerate TypeScript types |
| `npm run make-admin -- <username> [--revoke]` | Grant or revoke the admin role (service role, server-side) |

## Documentation

- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Authentication](docs/AUTHENTICATION.md)
- [Testing report](docs/TESTING_REPORT.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
- [Project features](docs/PROJECT_FEATURES.md)

## Security notes

- The Supabase service-role key is only read by server code (`src/lib/env.server.ts`, which imports `server-only`). It is never sent to the browser.
- Row Level Security is enabled on every table. Anonymous visitors have no table access. Every state change goes through `SECURITY DEFINER` functions that check the caller.
- LiveKit tokens are issued only to the two participants of an accepted call in an active session, and they expire after 2 hours.
- No credentials are committed. `.env.local` is git-ignored; `.env.example` contains names only.
