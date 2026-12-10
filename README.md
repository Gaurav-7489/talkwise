# TalkWise

**Learn together. Grow together.**

TalkWise is a peer-learning platform. Members list the topics they want to learn and the topics they can teach, find a helper through search or transparent rule-based matching, and run a learning session with chat and optional voice or video calls. After the session both people leave feedback, and their progress is tracked over time.

> **This branch is an interactive demo.** There is no sign-in and no backend. The app opens straight on the dashboard, every screen runs on realistic sample data stored in your browser, and messaging, matching and calls are simulated. It builds and deploys with **no API keys, credentials or environment variables**.

## Running the demo

Requirements: Node 22.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. You land on the dashboard as the sample member *Ananya Iyer*, who also has administrator access so the admin pages can be shown.

### Deploying to Vercel

Import the repository in Vercel and deploy with the default Next.js settings. No environment variables are needed. If the project still has Supabase or LiveKit variables from earlier, they are ignored by the demo.

## What is real and what is simulated

A yellow **Demo mode** bar sits at the top of every page, and every simulated feature carries a dashed **Simulated** label.

| Feature | In the demo |
| --- | --- |
| Discovery, filters, search, topics | Real logic over sample members |
| Smart matching | The same scoring rules as the database version, run in the browser, with the reasons shown for each match |
| Requests and sessions | Fully interactive: send, accept, decline, cancel, reschedule, start, complete, notes, feedback |
| Messaging | Your messages are stored locally. Delivery ticks, typing indicators and partner replies are simulated |
| Voice and video calls | Simulated call screen with ringing, timer, mute, camera and screen-share controls. If the browser allows it, your own camera preview is shown; nothing is transmitted |
| Notifications, progress, settings, admin | Real logic over local data |
| Your changes | Saved in `localStorage`, so they survive a reload. Settings › Demo controls or **Demo tools › Reset demo data** restores the sample data |

**Demo tools** (top right of the banner) can trigger an incoming learning request or an incoming voice or video call during a presentation.

## Project structure

```
src/app/(app)/         Demo routes (dashboard, discover, match, topics, requests,
                       messages, sessions, progress, profile, notifications,
                       settings, help, admin)
src/components/demo/   Demo shell, avatars, charts, chat thread, call overlay, dialogs
src/lib/demo/          Seed data, local store, matching rules, simulated replies
src/legacy/            The Supabase and LiveKit pages, auth pages and session proxy,
                       kept for future use and not routed
src/lib/supabase, src/lib/auth, supabase/
                       Backend integration code and database migrations, unchanged
```

The full backend version (Supabase auth and database, Realtime, LiveKit) is preserved in `src/legacy`, the integration libraries and the `supabase/` folder. To restore it, move the routes in `src/legacy/app` back under `src/app`, move `src/legacy/proxy.ts` back to `src/proxy.ts`, and follow the [deployment guide](docs/DEPLOYMENT_GUIDE.md).

## Tech stack

Next.js 16 (App Router, TypeScript strict) · Tailwind CSS v4 · Radix UI primitives with shadcn-style components · Framer Motion · Recharts · Lucide · Vitest · Playwright. The backend version adds Supabase and LiveKit.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js development server, production build and server |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm test` | Unit tests: demo seed data, matching rules, selectors, replies, validation and formatting |
| `npm run test:e2e` | Playwright tests for the demo: no sign-in, every route, chat, calls, requests, persistence, mobile layout |
| `npm run test:db` | Database tests for the backend version, against a **local** Supabase stack only |

To run the end-to-end tests against a running server, set `E2E_BASE_URL`, for example `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`. The old two-member journey test for the backend version is kept in `tests/legacy`.

## Documentation

The documents below describe the backend version.

- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Authentication](docs/AUTHENTICATION.md)
- [Testing report](docs/TESTING_REPORT.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
- [Project features](docs/PROJECT_FEATURES.md)

## Security notes

- The demo has no backend, no accounts and no secrets. All data stays in the visitor's browser.
- The preserved backend code reads the Supabase service-role key only on the server (`src/lib/env.server.ts`, which imports `server-only`).
- No credentials are committed. `.env.local` is git-ignored; `.env.example` contains names only.
