# TalkWise

**Learn together. Grow together.**

TalkWise is a peer-learning platform. Members list the topics they want to learn and the topics they can teach, find a helper through search or transparent rule-based matching, and run a learning session with chat and optional voice or video calls. After the session both people leave feedback, and their progress is tracked over time.

> **This build is a self-contained demo.** You sign in with one username and password that you configure. There is no database, no Google/Gmail sign-in and no external service. Every screen runs on realistic sample data stored in your browser, and the other side of each interaction (partner replies, calls) is simulated and clearly labelled.

## Signing in

| | Default | Change it with |
| --- | --- | --- |
| Username | `demo` | `TALKWISE_USERNAME` |
| Password | `TalkWise@2026` | `TALKWISE_PASSWORD` |

Set the environment variables in Vercel (**Settings → Environment Variables**, then redeploy) or in `.env.local`, or edit the defaults in [`src/lib/auth/config.ts`](src/lib/auth/config.ts). See [Authentication](docs/AUTHENTICATION.md) for how it works.

## Running locally

Requirements: Node 22.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in. You use the app as the sample member *Ananya Iyer*, who also has administrator access so the admin pages can be shown.

### Deploying to Vercel

Import the repository in Vercel and deploy with the default Next.js settings. Environment variables are optional (see above). Every push to `main` deploys to production.

## What is working and what is simulated

A yellow **Demo mode** bar sits at the top of every page, every simulated feature carries a dashed **Simulated** label, and **Help → Working vs simulated** lists both.

| Feature | Status |
| --- | --- |
| Sign-in, sign-out, protected pages | Working (checked on the server) |
| Discovery, filters, search, topics, smart matching | Working |
| Requests and sessions: send, accept, decline, cancel, reschedule, start, complete, notes, feedback | Working |
| Profile, settings, notifications, progress, administration | Working |
| Messaging | Your messages are working; partner replies, typing and read receipts are simulated |
| Partners accepting your requests, incoming requests, feedback you receive | Simulated |
| Voice and video calls | Simulated: ringing, timer, mute, camera and screen-share controls. Your own camera preview is shown if allowed; nothing is transmitted |
| Your changes | Saved in `localStorage`, so they survive a reload. **Demo tools › Reset demo data** restores the sample data |

**Demo tools** (top right of the banner) can trigger an incoming learning request or an incoming voice or video call during a presentation.

## Project structure

```
src/app/login/        Sign-in page
src/proxy.ts          Sign-in gate for every page
src/lib/auth/         Account settings, signed session cookie, login and logout actions
src/app/(app)/        App pages (dashboard, discover, match, topics, requests,
                      messages, sessions, progress, profile, notifications,
                      settings, help, admin)
src/components/demo/  App shell, avatars, charts, chat thread, call overlay, dialogs
src/lib/demo/         Sample data, local store, matching rules, simulated replies
```


## Tech stack

Next.js 16 (App Router, TypeScript strict) · Tailwind CSS v4 · Radix UI primitives with shadcn-style components · Framer Motion · Recharts · Lucide · Vitest · Playwright.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js development server, production build and server |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm test` | Unit tests: sign-in tokens, sample data, matching rules, selectors, replies, validation and formatting |
| `npm run test:e2e` | Playwright tests: sign-in, wrong password, logout, protected pages, every route, chat, calls, requests, persistence, mobile layout |

To run the end-to-end tests against a running server, set `E2E_BASE_URL`, for example `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`. The tests sign in with `TALKWISE_USERNAME` / `TALKWISE_PASSWORD` if set, otherwise with the defaults.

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

- The password is only read on the server and compared in constant time; it is never sent to the browser.
- Sessions are HMAC-signed, HTTP-only cookies that expire after 7 days. Tampered or expired cookies are rejected.
- No credentials are committed. `.env.local` is git-ignored; `.env.example` contains placeholders only.
- Member data is sample data in the visitor's browser; nothing personal is stored on the server.
