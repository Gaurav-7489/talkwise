# Testing report

Date: 10 December 2026. Environment: Linux container, Node 22, Next.js 16.5.1, local Supabase stack (Supabase CLI 3.6, Postgres in Docker), Chromium through Playwright 1.65.

The tests are grouped by what they actually exercise, so they are not over-claimed:

- **Automated, pure.** No network or database.
- **Automated, live local services.** A real Postgres, Auth and Realtime from the local Supabase stack. Nothing is mocked.
- **Automated, end-to-end.** A real browser against the running app and the local stack.
- **Manual checks.** Run by hand during development; not part of `npm test`.
- **Not tested.** Stated explicitly.

No test mocks Supabase or the database.

## Results

| Suite | Command | Kind | Result |
| --- | --- | --- | --- |
| Unit | `npm run test:unit` | Automated, pure | **59 / 59 passed** |
| Database | `npm run test:db` | Automated, live local Supabase | **36 / 36 passed** |
| End-to-end | `npm run test:e2e` | Automated, browser + live local Supabase | **2 / 2 passed**: against `next dev` once, and against the production build (`next build` + `next start`) twice in a row |
| Type check | `npm run typecheck` | Static | Passed |
| Lint | `npm run lint` | Static | Passed (0 problems) |
| Production build | `npm run build` | Static | Passed (all 33 routes compiled) |

## What the automated tests cover

### Unit (`tests/unit`)

- Username normalisation (trim, lower-case, NFKC), allowed characters, length, reserved names, and the synthetic identifier on the `.invalid` domain
- Password policy (length, letter plus number, 72-character limit, whitespace), the login schema not leaking policy, and password-change confirmation
- Learning request validation (5-minute and 60-day scheduling window, objective length, method), feedback ranges, profile, language, report and topic schemas
- Duration and clock formatting, initials, error-message mapping that hides unknown errors, and open-redirect protection (`//evil`, `/\evil`, absolute URLs, control characters)

### Database (`tests/db`, runs only against a local stack; refuses other URLs)

Security (`security.test.ts`):

- Anonymous visitors read no rows from 9 tables and cannot call member functions
- Outsiders cannot read or post to another pair's conversation, cannot impersonate a sender, and cannot read other members' sessions, requests, preferences or notifications
- `profiles.last_seen_at` is not readable
- Members cannot edit another profile or raise their own role, status, rating or username
- Direct writes to sessions, feedback and notifications are refused
- Admin functions return `forbidden` for non-admins; the service-only rate limiter is refused
- **Realtime:** a real subscription to the private `conversation:<id>` channel succeeds for a member and is refused for an outsider

Workflows (`workflows.test.ts`):

- Self-requests, duplicate pending requests, a helper not teaching the topic, and unavailable helpers for "now" are refused; scheduled requests are allowed
- **Concurrency:** two simultaneous accepts from two devices of the helper, plus a simultaneous cancel by the learner, produce exactly one outcome and at most one session
- Expired requests cannot be accepted
- Full session lifecycle: feedback refused before completion, start, complete, one feedback per participant, out-of-range ratings refused, helper rating counts only feedback received as a helper, helped count and progress updated
- Outsiders cannot start, cancel or complete someone else's session or call into it
- One live call per session; only the callee can answer; completing the session ends the call
- Blocking cancels the shared session, stops messages and requests, and hides each member from the other's discovery and profile; self-block refused; unblock works
- A suspended member cannot act, message or edit their profile, and is hidden from discovery; the partner cannot start their shared session
- Admins cannot moderate themselves or handle reports involving themselves; suspension is written to the audit log with its reason
- Matching queue: a waiting learner is matched and notified when a suitable helper becomes available; `find_matches` scores are between 0 and 100

### End-to-end (`tests/e2e/two-user-journey.spec.ts`)

One test follows the 20-step journey from the brief with two separate browser contexts:

1. Register helper and learner with username and password only, and complete onboarding
2. A wrong password gets the generic error
3. The learner finds the helper on Discover and Smart matching and sends a request
4. The helper sees it and accepts; both are taken to the session
5. Real-time chat both ways, typing indicator, and the "Seen" read receipt
6. Start session; the call area shows either call buttons or the "not configured" notice
7. Shared notes saved; session completed
8. Both leave feedback once
9. Progress shows the session and topic; the helper's profile shows the 5.0 rating
10. Notifications are listed
11. A third member is made admin, opens the admin dashboard, suspends the learner with a reason; the learner is redirected to `/suspended`; the audit log shows the reason
12. Logout and login again
13. No uncaught page errors in either member's browser

A second test checks that the 6th registration from one network within an hour is refused.

## Defects found by testing and fixed

| Defect | Found by | Fix |
| --- | --- | --- |
| A chat message sent between page load and the realtime subscription becoming ready was not shown to the recipient | E2E against the production build | The chat fetches any newer messages on every successful (re)subscription |
| Call state could change between the initial load and the subscription | Code review after the above | Subscribe first, then load |
| Call view crashed while the other participant had not joined (`useIsSpeaking` without a participant) | Manual call check | Speaking indicator only when a participant exists |
| A failed first connection to the media server closed the call silently | Manual call check | Shows "Could not connect" with Try again and Leave |
| Chat times were formatted in the server's timezone during SSR | Hydration review | Times render on the client only |
| Admins could review reports filed against themselves | Admin review | Refused in the database and hidden in the UI |

## Manual checks (not automated)

- Mobile (iPhone 13 viewport) and dark mode screenshots of the landing page, dashboard, sessions, session detail, chat and settings: no horizontal overflow, readable contrast
- Call signalling with placeholder LiveKit credentials: ringing, incoming-call dialog, accept, token issued with HTTP 200 for both participants and 404 for a call the member is not part of; media connection failure handled with retry and leave
- Theme switching persists; notification preferences, privacy switches and wrong-current-password handling in Settings
- Security headers on responses: `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (camera, microphone and display capture for the same origin only)

## Not tested

- **Live voice and video media.** No LiveKit server or credentials were available. Token issuing, signalling and failure handling are tested, but audio and video between two people have not been verified. Run the journey with LiveKit configured before relying on calls.
- **Hosted Supabase and Vercel deployment.** No project credentials were available; see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).
- **`pg_cron` schedule.** The job is created when the extension exists. The maintenance function itself is exercised by the app and the tests.
- Load and performance testing, and assistive-technology testing with real screen readers. Components use semantic roles, labels and focus styles, but no formal audit was done.

## Running the tests

```bash
npx supabase start
```

```bash
npm run test:unit
```

```bash
npm run test:db
```

```bash
npm run test:e2e
```

If Chromium is pre-installed elsewhere, set `PLAYWRIGHT_CHROMIUM_PATH`. To test a deployed or production build, set `E2E_BASE_URL`; the E2E test still needs the local Supabase service key to clean up the members it creates.
