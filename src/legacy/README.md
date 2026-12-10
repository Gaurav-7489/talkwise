# Legacy backend routes

These files are the Supabase and LiveKit version of TalkWise: sign-in and registration,
onboarding, the database-backed app pages, the LiveKit token route and the session proxy.
They are kept for future use but are **not routed**: Next.js only serves files under `src/app`.

To restore the backend version, move `app/*` back under `src/app` (replacing the demo pages),
move `proxy.ts` back to `src/proxy.ts`, set the variables in `.env.example`, and follow
`docs/DEPLOYMENT_GUIDE.md`.
