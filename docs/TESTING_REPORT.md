# Testing report

Date: 11 December 2026. Environment: Linux container, Node 22, Next.js 16.5.1 production build (`next build` + `next start`), Chromium through Playwright 1.65.

## Summary

| Suite | Command | Result |
| --- | --- | --- |
| Type check | `npm run typecheck` | Passed |
| Lint | `npm run lint` | Passed, no warnings |
| Unit | `npm test` | **57 / 57 passed** |
| End-to-end | `npm run test:e2e` | **10 / 10 passed** against the production build |
| Exploratory crawl | scripted browser | 23 pages, 73 internal links and ~415 buttons: no crashes, console errors or broken links |

## Unit tests (`tests/unit`)

- **Sign-in tokens** (`auth.test.ts`): a valid token round-trips; a token signed with another key, a tampered payload, an expired token and malformed input are all rejected; constant-time string comparison.
- **Date refresh**: saved sample data from an earlier day is moved forward by whole days so "today" and "upcoming" stay correct; data from today is unchanged.
- **Sample data and logic** (`demo.test.ts`): seed integrity, smart-match scoring and ordering, selectors, simulated replies.
- **Validation and formatting** (`validation.test.ts`, `utils.test.ts`): form schemas, durations, initials, safe post-login redirects.

## End-to-end tests (`tests/e2e/demo.spec.ts`)

| Test | What it proves |
| --- | --- |
| Protected pages redirect to sign-in | `/`, `/dashboard`, `/register`, `/onboarding` and `/sessions` go to `/login` (with `next=` kept); `/about` stays public |
| Wrong credentials | Wrong password and empty fields show clear errors and stay on `/login` |
| Sign in, return, log out | Signing in returns to the page you asked for; `/login` then goes to the dashboard; the account menu shows the user; Log out returns to `/login` with a confirmation and the dashboard is locked again |
| Forged cookie | A hand-made session cookie is rejected |
| Every route renders | All 26 app and public routes load with a heading, no 404 and no browser errors |
| Chat | Sending a message shows delivery and a simulated reply |
| Video call | The simulated call connects, mute toggles, leave ends it |
| Requests | Accepting a request creates a session that opens from the toast |
| Persistence | Changes survive a reload (local storage) |
| Mobile | Key pages fit a 390 px wide screen with no horizontal scrolling |

## How to run

```bash
npm run typecheck && npm run lint && npm test
```

```bash
npm run build && npm start
```

```bash
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
```

If Chromium is installed elsewhere, set `PLAYWRIGHT_CHROMIUM_PATH`. If you changed the account, set `TALKWISE_USERNAME` and `TALKWISE_PASSWORD` for the end-to-end run too.
