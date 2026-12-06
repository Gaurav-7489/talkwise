# TalkWise

A topic-based peer learning platform for Ritika Sharma’s BCA project at Bahra University. The supplied four-page TalkWise synopsis is the primary scope document. This is a Next.js application with real Supabase integrations; it never substitutes local mock users, messages, or statistics when credentials are missing.

## Hosted demonstration

Open **https://talkwise-ritika.vercel.app/**. The dedicated Supabase database is already initialized. Use the separately delivered private demo setup file for the three demonstration accounts and local client configuration. Do not commit that file or session data.

Source repository: **https://github.com/Gaurav-7489/talkwise**. Deployment configuration and verification are documented in [`docs/deployment.md`](docs/deployment.md).

The main learning workflow and actual Supabase Realtime delivery have been verified against this deployment. Public confirmation/recovery email delivery and LiveKit calls still require their external configuration. See `docs/delivery-status.md` for exact verification and remaining steps.

## Implemented experience

- Landing page, community guide, privacy information, and responsive workspace.
- Email/password registration, login, logout, recovery, and password updates through Supabase Auth.
- Cookie-backed sessions, token refresh, protected workspace, and server-verified API identity.
- Onboarding, profile editing, private avatar uploads, interests, expertise, topic preferences, modes, and availability.
- Search helpers by name/topic, filter expertise and availability, and send learning requests.
- Accept, decline, and cancel requests. Acceptance atomically creates a session and conversation.
- Matching queue: opposite learner/helper intent, identical topic and mode, available profiles, expertise checks, blocked-user exclusion, FIFO selection, cancellation, and 20-minute expiry.
- Persistent, participant-only text conversations with Supabase Realtime, cursor pagination, reconnect catch-up, and retry-safe message IDs.
- Session history and completion; completed conversations become read-only.
- Session-scoped LiveKit access tokens, microphone/camera controls, connection status, permission errors, and leaving calls. Requires LiveKit configuration.
- Private feedback, blocking/unblocking, report submission, and notifications.

## Run locally

Requirements: Node.js 22 or later (Node 24 is used in CI and Vercel; `.nvmrc` selects it), npm, a Supabase project, and optionally LiveKit. The package lock is committed; use `npm ci` for repeatable installation.

```sh
cd talkwise
npm ci
cp .env.example .env.local
# Fill in the two NEXT_PUBLIC_SUPABASE_* values.
npm run dev
```

PowerShell: replace the `cp` line with `Copy-Item .env.example .env.local`. Open `http://localhost:3000`. The development wrapper also accepts managed-preview host/port flags; it does not affect a Vercel build.

## Supabase setup

1. Create a **dedicated** project. The SQL file is a one-time initialization for an empty project; do not apply it to an unrelated app or rerun it after initialization.
2. Run the complete contents of `supabase/schema.sql` in Supabase SQL Editor. It creates the topic taxonomy, schema, indexes, functions, grants, RLS policies, private avatar bucket, and Realtime publication entries.
3. In project settings, keep the Data API’s exposed schemas limited to `public`; do **not** expose `private`. The script explicitly grants authenticated access while enforcing row policies.
4. Copy the project API URL and **publishable key** into `.env.local`. No service-role or secret key is required by the application.
5. Configure Authentication → URL Configuration with your local/deployment site URL. Add the exact origins you use and their `/auth/callback`, `/auth/confirm`, and `/reset-password` routes to the allowed redirects.
6. Enable email/password authentication. With email confirmation enabled, users must confirm before login. Configure a mail provider for reliable registration/recovery; the default Supabase mail service has delivery restrictions. See the official [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).
7. Confirm `messages`, `learning_requests`, `sessions`, `match_queue`, and `notifications` belong to the `supabase_realtime` publication. The SQL script configures this; hosted delivery still needs an end-to-end check.
8. Restart the local app or rebuild the deployment after adding public environment variables.

`profiles` is created by an Auth sign-up trigger. Do not manually add an orphan profile. Users complete their profile through onboarding. Only the fixed topic taxonomy is seeded; the production UI contains no fabricated people or activity.

The API uses the signed-in user’s Supabase session. Business operations go through exposed `SECURITY INVOKER` wrappers; the private implementations validate `auth.uid()` and carry out atomic changes. Direct mutation privileges are intentionally narrow. See `docs/architecture.md`.

## Voice/video setup

The synopsis specifies **LiveKit**, so it takes precedence over the text brief’s optional custom WebRTC signaling approach. LiveKit provides the WebRTC transport and signaling. Text chat uses Supabase independently.

```dotenv
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_server_api_key
LIVEKIT_API_SECRET=your_server_api_secret
```

These are server-only values. Never prefix the key/secret with `NEXT_PUBLIC_`. Obtain them from your own LiveKit Cloud project or a self-hosted server. Use HTTPS outside localhost, allow browser microphone/camera permissions, and test between two devices/networks. LiveKit Cloud manages ICE/STUN/TURN; for self-hosting, configure reachable UDP/TCP media ports, TLS, and TURN as described in the official [deployment guide](https://docs.livekit.io/transport/self-hosting/deployment/).

Joining a call requests a fresh two-minute room-scoped token only after the API verifies active session membership. Leaving the media call does not end the learning session. Completing/blocking closes the database session and attempts to delete the media room. If LiveKit is unavailable, text still works. A previously issued token can remain usable until expiry if the provider does not revoke it; do not treat this MVP as a strict real-time token-revocation system. Run a real two-device permission/disconnection test before presenting calls as verified.

## Checks

```sh
npm run lint
npm run typecheck
npm run test:db
npm run test:validation
npm run build
```

The database suite uses PGlite’s PostgreSQL engine with a minimal test-only Auth/Storage scaffold. It executes the actual application SQL and tests request ownership, state transitions, matching, conversation isolation, sender spoofing, completion, feedback/report privacy, blocking, avatars, and anonymous access. It does **not** verify hosted email delivery, storage transport, Realtime replication, or LiveKit.

For Playwright, start the app separately, then:

```sh
# API/browser-independent smoke checks
npx playwright test tests/e2e/public.api.spec.ts
# UI checks on your development machine
npx playwright install chromium
npx playwright test tests/e2e/layout.ui.spec.ts
```

Set `PLAYWRIGHT_BASE_URL` when using another origin. If your environment requires an outbound proxy, set `PLAYWRIGHT_PROXY_SERVER` to that existing proxy URL. Use Node’s supported `NODE_USE_ENV_PROXY=1` for the Supabase SDK in that environment. Run separate test invocations sequentially to avoid sharing Playwright artifact directories.

Set `PLAYWRIGHT_START_SERVER=1` to let Playwright start the previously built production server on `http://127.0.0.1:3000`. Leave it unset when targeting a hosted site. The GitHub workflow uses this option for public API and responsive UI checks; it does not receive backend credentials or run the live-service mutation suite.

The configured-service integration test uses two **dedicated, confirmed test accounts**, writes persistent test data, and verifies real Realtime delivery:

```dotenv
E2E_ALLOW_MUTATIONS=1
E2E_LEARNER_EMAIL=your_dedicated_learner_email
E2E_LEARNER_PASSWORD=your_test_password
E2E_HELPER_EMAIL=your_dedicated_helper_email
E2E_HELPER_PASSWORD=your_test_password
```

Export these and the two public Supabase variables into your shell before `npx playwright test tests/e2e/live.api.spec.ts`. This test is explicitly skipped until configured. Use a test project: it changes those accounts’ profiles and creates requests, messages, sessions, and feedback. Tests must never silently use real member accounts. Camera/microphone and two-device calls need manual verification as well.

## Vercel deployment

1. Push the source and lockfile to `Gaurav-7489/talkwise`.
2. Connect the repository to the existing **talkwise-ritika** Vercel project; select Next.js, Node 24, and the repository root. Install/build: `npm ci` / `npm run build`. `vercel.json` records the build settings. No static export is configured; API routes need a server deployment.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and optionally `NEXT_PUBLIC_SITE_URL` with the production origin. Add the three server-only LiveKit variables when ready.
4. Deploy and add the resulting production origin to Supabase’s allowed redirects. If you change public env values, redeploy.
5. Test registration/confirmation, login, profile saving, two-account requests, queue matching, chat delivery, authorization, completion, and logout on the deployed URL. Never infer hosted functionality from a successful build alone.

## Five-minute teacher demonstration

See `docs/demo-guide.md`. Use two real confirmed accounts in separate browser profiles or on two devices. Set one as a helper with JavaScript expertise and one as a learner. Start with a request, accept it, exchange messages, finish the session, and submit feedback. Then show opposite-intent queue matching. Demonstrate voice/video only when LiveKit is actually configured and tested.

## Limits of the MVP

Reports are stored for manual administrator review; there is no moderation dashboard or 24-hour moderation service. Expertise is self-described. Matching uses exact topic/mode and opposite intent; it is not an AI ranking model. There are no scheduled appointments, payments, group calls, attachments, call recordings, or automated account-deletion workflow. These are outside the submitted synopsis’s core MVP. Session/notification lists show the latest 100 records; message history has full cursor pagination. Backend availability and email/call delivery depend on the configured services.
