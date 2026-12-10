# Deployment guide

TalkWise deploys as one Next.js app on Vercel with a Supabase project behind it. LiveKit is optional and enables voice and video calls.

```mermaid
flowchart LR
  GH[GitHub branch] -->|push| V[Vercel build]
  V --> APP[talkwise app]
  APP --> SB[(Supabase project)]
  APP --> LK[LiveKit Cloud or self-hosted]
```

## 1. Create a Supabase project

Use a **new** project for this version. Do not apply these migrations to the database of the previous TalkWise deployment: the schema is different, and applying it there would overwrite production data.

1. Create a project at supabase.com. The free tier is enough to start.
2. **Authentication → Sign In / Providers**:
   - turn **off** "Allow new users to sign up" (accounts are created only by the app's server action, through the admin API)
   - turn **off** "Confirm email"
   - leave every other provider disabled
3. **Authentication → Rate limits**: the defaults are fine. The app has its own limits.
4. **Database → Extensions**: enable `pg_cron` (optional). Without it, maintenance still runs from the app.

## 2. Apply the database migrations

Run these from your machine:

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <your-project-ref>
```

```bash
npx supabase db push
```

`db push` applies `supabase/migrations/*` in order: schema, security, functions, realtime and storage, topic seed data and helpers. If you enable `pg_cron` after pushing, create the schedule by running this in the SQL editor:

```sql
select cron.schedule('talkwise-maintenance', '* * * * *', $$select private.run_maintenance()$$);
```

## 3. Configure Vercel

1. Import the GitHub repository in Vercel (framework preset: Next.js; build command `next build`; Node 22).
2. Add these environment variables for Production and Preview:

| Variable | Where to find it | Exposed to the browser? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API keys (anon or publishable) | yes (safe, RLS applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API keys (service_role or secret) | **no, server only** |
| `NEXT_PUBLIC_LIVEKIT_URL` | LiveKit project URL (`wss://…`) | yes |
| `LIVEKIT_API_KEY` | LiveKit → Settings → Keys | **no** |
| `LIVEKIT_API_SECRET` | LiveKit → Settings → Keys | **no** |
| `NEXT_PUBLIC_APP_URL` | Your deployment URL | yes |

The service-role key is read only in `src/lib/env.server.ts` and `src/lib/supabase/admin.ts`, which import `server-only`; the build fails if client code tries to import them.

3. Deploy. Open the site, register an account and complete onboarding.

## 4. Create the first administrator

From a machine with the production environment variables available (for example `vercel env pull .env.local`):

```bash
npm run make-admin -- <username>
```

## 5. LiveKit (optional)

1. Create a project on LiveKit Cloud. The free "Build" tier includes a monthly allowance of participant minutes; usage beyond it is billed by LiveKit. Check current pricing before going live. A self-hosted LiveKit server is the alternative with no per-minute cost.
2. Add the three LiveKit variables in Vercel and redeploy.
3. Without these variables, the session page shows "Voice and video calls are not set up", and chat keeps working.

Recording is not enabled; tokens never grant recording rights.

## 6. Post-deployment checklist

- [ ] Registering creates an account without any email being sent
- [ ] Login with a wrong password shows "Invalid username or password."
- [ ] Two accounts can request, accept, chat in real time, start and complete a session, and leave feedback
- [ ] With LiveKit configured, a voice and a video call connect both ways (mute, camera and screen share work)
- [ ] `/admin` is reachable only by the administrator
- [ ] Supabase → Authentication → Users shows `@auth.talkwise.invalid` identifiers and nothing else
- [ ] `SUPABASE_SERVICE_ROLE_KEY` does not appear in any browser bundle (search the deployed JavaScript)

## Rolling back

Vercel keeps every deployment; promote the previous one from the Deployments tab. Database migrations are forward-only. Take a backup (Database → Backups) before pushing schema changes to a project with real data.

## Local development

See the [README](../README.md#quick-start-local). Local Supabase settings are in `supabase/config.jsonc` (signups disabled, email confirmation off, minimum password length 8).
