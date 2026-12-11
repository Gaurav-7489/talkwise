# Deployment guide

TalkWise is a standard Next.js app with no database or external services.

## Vercel

1. Import the GitHub repository in Vercel (or use the existing project). Framework preset: **Next.js**, default build settings.
2. Optional but recommended: in **Settings → Environment Variables** add `TALKWISE_USERNAME` and `TALKWISE_PASSWORD` (and optionally `TALKWISE_AUTH_SECRET`, a long random string) for the Production environment.
3. Deploy. Every push to `main` deploys to production automatically.

After changing an environment variable, redeploy (Deployments → … → Redeploy) for it to take effect.

## Locally

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000 and sign in. Without environment variables the defaults from `src/lib/auth/config.ts` apply.

## Checks before a release

```bash
npm run typecheck && npm run lint && npm test
```

```bash
npm run build && npm start
```

```bash
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
```
