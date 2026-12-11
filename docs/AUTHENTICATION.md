# Authentication

TalkWise uses a **single account with a username and password** that the project owner configures. There is no email, social login (Google/Gmail), sign-up form or third-party authentication service.

## Configuring the account

| Setting | Environment variable | Default (in `src/lib/auth/config.ts`) |
| --- | --- | --- |
| Username | `TALKWISE_USERNAME` | `demo` |
| Password | `TALKWISE_PASSWORD` | `TalkWise@2026` |
| Cookie signing key (optional) | `TALKWISE_AUTH_SECRET` | derived from username and password |

Environment variables take priority over the defaults. On Vercel: **Project → Settings → Environment Variables**, add the variables for *Production*, then redeploy. Locally: put them in `.env.local` (see `.env.example`), or edit the defaults in `src/lib/auth/config.ts`.

The username is not case-sensitive; the password is.

## How it works

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant P as Proxy (src/proxy.ts)
  participant A as Server action (login)
  B->>P: GET /sessions
  P-->>B: 307 → /login?next=/sessions (no valid cookie)
  B->>A: POST username + password
  A->>A: constant-time compare with configured credentials
  A-->>B: Set-Cookie tw_session (signed, HTTP-only) + redirect to /sessions
  B->>P: GET /sessions (cookie)
  P->>P: verify HMAC signature and expiry
  P-->>B: page
```

- **Login** (`src/lib/auth/actions.ts`): a server action compares the submitted username and password with the configured ones using a constant-time comparison. A wrong attempt waits 400 ms before answering, which slows down guessing. The password never reaches the browser.
- **Session**: a cookie `tw_session` holding `username + expiry`, signed with HMAC-SHA-256 (`src/lib/auth/token.ts`, Web Crypto). It is `HttpOnly`, `SameSite=Lax`, `Secure` in production and lasts 7 days.
- **Protection** (`src/proxy.ts`): every request except `/login`, `/about`, `/privacy` and `/terms` needs a valid cookie; otherwise the visitor is redirected to `/login` and returned to the original page after signing in. The app layout checks the session again on the server.
- **Logout**: the account menu, the sidebar button and Settings call a server action that deletes the cookie and returns to `/login`.
- Changing the password (or `TALKWISE_AUTH_SECRET`) invalidates all existing sessions. A forged or tampered cookie is rejected.

## Tests

- `tests/unit/auth.test.ts`: token round trip, wrong secret, tampering, expiry, malformed input.
- `tests/e2e/demo.spec.ts` → *sign-in*: redirects, wrong password, return to the requested page, logout, forged cookie.
