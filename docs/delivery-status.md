# Hosted demonstration

Application: https://talkwise-ritika.vercel.app/

Supabase: dedicated **TalkWise** project in Gaurav-7489’s organization, Mumbai region. The schema, explicit grants, all 12 tables’ RLS policies, private avatar bucket and Realtime publication have been applied. The deployed API reads the actual topic taxonomy from PostgreSQL. On 6 December 2026, the project was ACTIVE_HEALTHY; the advisor completed its security, performance, and health checks and reported one warning: leaked-password protection is disabled.

The private demonstration setup file delivered separately contains three **administratively confirmed demonstration accounts**. Their profiles are explicitly labelled as demo/test identities. Passwords and sessions are excluded from the source archive and repository. These accounts let the teacher use the core learning flows without relying on email delivery. They are real Supabase accounts with real records, not an alternate fake backend.

Public registration retains email confirmation. The demo email addresses are reserved test addresses and cannot receive mail. Configure the real SMTP provider and Supabase production Site URL/redirect allowlist before presenting public registration emails or recovery emails as verified. This does not affect password login for the prepared demo accounts.

LiveKit is not configured. Its server token endpoint and media controls are implemented; the app explicitly reports missing media configuration and keeps text chat available. Microphone/camera permissions, media connectivity, mute/camera controls and call disconnection must be tested after adding LiveKit credentials. No successful call is claimed.

## Verified checks

| Check                                 | Evidence                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production compilation and TypeScript | `npm run build` passes with real Supabase configuration                                                                                                                                                                                                                                                                         |
| ESLint                                | Passes; generated reports and private test fixtures are excluded                                                                                                                                                                                                                                                                |
| PostgreSQL workflow/RLS suite         | 10 Node test results pass (nine detailed cases plus parent test)                                                                                                                                                                                                                                                                |
| Input and callback security           | Three validation tests pass                                                                                                                                                                                                                                                                                                     |
| Hosted HTTP smoke                     | Four Playwright API tests pass against the deployment                                                                                                                                                                                                                                                                           |
| Hosted user workflows                 | Three real accounts: login, onboarding/profile, discovery, authorized requests, acceptance/idempotence, two-way persisted messaging, outsider rejection, completion/read-only history, feedback/report submission, decline/cancel, matching/block/unblock, private avatar upload/signed download, notifications and logout pass |
| Actual Realtime delivery              | The live Playwright integration test receives the inserted message through a Supabase Postgres Changes subscription, then completes the session and saves feedback                                                                                                                                                              |
| Desktop public UI                     | Deployed homepage inspected; registration navigation inspected in the managed preview                                                                                                                                                                                                                                           |

The hosted API checks use this environment’s provided outbound proxy. Run test invocations sequentially, or give concurrent runs separate output/report directories and separate accounts.

The automated responsive UI suite is provided but could not run here: its required Chromium executable was unavailable, and the official browser download was denied by the environment. Mobile/tablet browser behavior is therefore not claimed as automatically verified. The CSS includes responsive and reduced-motion layouts; run `layout.ui.spec.ts` on a development machine with Playwright Chromium installed.

## Remaining external steps

- Source now targets **Gaurav-7489/talkwise**, created by the user. The repository includes GitHub Actions checks, a Node 24 selection, and repeatable Vercel build settings. Verify the first Actions run and the existing Vercel project's Git connection after upload.
- Configure SMTP and Supabase Site URL/redirects for real registration/recovery email delivery.
- Supply LiveKit credentials and run a real two-device call check to enable verified voice/video.

The README and demo guide describe local setup, fresh database installation, testing, deployment and the teacher presentation. Do not reapply the one-time SQL initialization to the already configured hosted database.

## Release preparation — 6 December 2026

The attached archive was restored and checked with Node 24 against its lockfile. ESLint, TypeScript, a production build with the existing Supabase client configuration, all 10 database test results, and all three validation tests passed. All four public API smoke tests also passed against the hosted application. These are fresh checks; authenticated multi-user results in the table above are retained evidence from the earlier handover.

The new GitHub workflow runs those code checks and attempts the five existing browser UI tests plus four public API tests against a local production server. It uses no live user credentials. The release environment still cannot download Playwright Chromium (download denied), so current automated responsive UI verification must come from the GitHub run or a developer machine. `docs/deployment.md` records the target project and setup details.
