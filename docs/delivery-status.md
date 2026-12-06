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

The responsive UI suite passed in GitHub Actions on 6 December 2026: landing-page layout and registration navigation at 320, 390, 768, and 1440 pixels, plus login/recovery form checks. Chromium could not be downloaded in the local release environment, so these are GitHub runner results. They cover the public pages named in `layout.ui.spec.ts`; they do not establish authenticated workspace layout or real-device media behavior.

## Remaining external steps

- Configure SMTP and Supabase Site URL/redirects for real registration/recovery email delivery.
- Supply LiveKit credentials and run a real two-device call check to enable verified voice/video.

The README and demo guide describe local setup, fresh database installation, testing, deployment and the teacher presentation. Do not reapply the one-time SQL initialization to the already configured hosted database.

## Release preparation — 6 December 2026

The user-created **Gaurav-7489/talkwise** repository contains the project, and its first [GitHub Actions run](https://github.com/Gaurav-7489/talkwise/actions/runs/47621738791) passed. The existing Vercel project was initially deployed from Git commit `c45565c04ac7911f0ef01dc7f1ad20478c2fd2ba` and reached READY. The user then connected the repository in Vercel's Git settings; the Vercel API confirms that `talkwise-ritika` is linked to this repository. The production branch is `main`.

The attached archive was restored and checked with Node 24 against its lockfile. ESLint, TypeScript, a production build with the existing Supabase client configuration, all 10 database test results, and all three validation tests passed. All four public API smoke tests also passed against the hosted application. These are fresh checks; authenticated multi-user results in the table above are retained evidence from the earlier handover.

The new GitHub workflow passed those code checks, all five browser UI tests, and all four public API tests against a local production server. It uses no live user credentials. The release environment still cannot download Playwright Chromium (download denied); the passing browser results came from the GitHub runner. `docs/deployment.md` records the target project and setup details.
