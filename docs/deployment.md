# GitHub and Vercel deployment

## Targets

| Setting                 | Value                               |
| ----------------------- | ----------------------------------- |
| Source                  | `Gaurav-7489/talkwise`              |
| Production branch       | `main`                              |
| Vercel team             | `gaurav-7489s-projects`             |
| Existing Vercel project | `talkwise-ritika`                   |
| Public app              | https://talkwise-ritika.vercel.app/ |
| Framework               | Next.js                             |
| Node                    | 24.x                                |
| Root directory          | Repository root                     |
| Install                 | `npm ci`                            |
| Build                   | `npm run build`                     |

Use the existing Vercel project so its environment variables and public address remain associated with the application. In Project Settings → Git, connect `Gaurav-7489/talkwise`, then select `main` as the production branch. Verify the linked repository and trigger a deployment from that commit. A manual source deployment alone does not establish automatic deployments for future pushes.

On 6 December 2026, this connection was completed for the existing project and verified through Vercel's repository filter. The repository's GitHub Actions checks are enabled. Pushes to `main` use the Vercel Git integration for production deployments.

## Environment

The existing project already has `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` for production, preview, and development. Client values are bundled during the build; changes require a new deployment. Use `http://localhost:3000` for local development and the actual production origin for the production Site URL.

The repository includes `.env.example` only. `.env.local`, LiveKit secrets, demo passwords, browser sessions, and test reports are ignored. No Supabase service-role key is used.

The hosted TalkWise database already exists. Do not reapply `supabase/schema.sql` or create a replacement database for this deployment.

## Automated checks

`.github/workflows/ci.yml` runs for pushes and pull requests to `main`. It installs the lockfile with Node 24, runs ESLint, TypeScript, database access/workflow tests, validation tests, and a production build. It then installs Chromium and runs public API checks plus responsive/keyboard UI checks against a local production server.

CI uses no deployment tokens or real member accounts. The tests that write to a real Supabase project remain outside this workflow. GitHub Actions checks and Vercel builds are separate; do not assume an Actions failure prevents production deployment unless an additional deployment gate is explicitly configured.

To reproduce the browser-independent checks:

```sh
npm ci
npm run lint
npm run typecheck
npm run test:db
npm run test:validation
npm run build
```

After installing Chromium with `npx playwright install chromium`, set `PLAYWRIGHT_START_SERVER=1` and run `npm run test:smoke` or `npm run test:ui`. This starts the built server automatically on port 3000. To check the hosted application, leave `PLAYWRIGHT_START_SERVER` unset, set `PLAYWRIGHT_BASE_URL=https://talkwise-ritika.vercel.app`, and run `npm run test:smoke`.

## Release verification

Check that the production deployment is READY and its Git commit matches `main`. Verify the public address, login/register/recovery/community pages, signed-out workspace redirect, unauthorized private API rejection, invalid input handling, and cross-origin request protection. The public topic endpoint should return the database taxonomy.

Registration/recovery email delivery still depends on production Auth URL settings and SMTP. LiveKit calls require provider credentials and a two-device test. Neither capability is established by a successful GitHub push or Vercel build.
