# Authentication

TalkWise uses **username and password only**. There is no email address, phone number, one-time code, magic link, social login or CAPTCHA. Members never see, enter or receive anything except their username and password.

## How it works on top of Supabase Auth

Supabase Auth identifies accounts by email. TalkWise derives a fixed internal identifier from the username:

```
alice_01  →  alice_01@auth.talkwise.invalid
```

- `.invalid` is reserved by RFC 2606 and can never resolve, so no message can be sent to it, now or later.
- The identifier is built only on the server (`usernameToSyntheticEmail`) and never shown in the UI, stored in a visible column or used for communication.
- Accounts are created with `email_confirm: true` through the service-role admin API, so Supabase never tries to send a confirmation.
- Public sign-up is disabled in Supabase (`enable_signup = false`). The only way to create an account is the TalkWise registration action, which applies validation and rate limits.

```mermaid
sequenceDiagram
  autonumber
  actor U as Visitor
  participant A as registerAction (server)
  participant RL as hit_rate_limit
  participant SA as Supabase Auth (service role)
  participant DB as Postgres trigger
  U->>A: username, password
  A->>A: normalise (NFKC, trim, lower-case) and validate
  A->>RL: register:ip:<ip> (5 per hour)
  A->>SA: admin.createUser(synthetic id, password, email_confirm)
  SA->>DB: on auth.users insert → profiles + user_preferences
  A->>SA: signInWithPassword → session cookies
  A-->>U: redirect /onboarding
```

## Rules

| Rule | Value |
| --- | --- |
| Username | 3–20 characters, `a–z`, `0–9`, `_`, starts with a letter, case-insensitive and stored lower-case, unique; reserved names such as `admin` and `support` are refused |
| Password | 8–72 characters (bcrypt limit) with at least one letter and one number, no leading or trailing spaces |
| Registration rate limit | 5 accounts per hour per IP |
| Login rate limit | 30 attempts per 10 minutes per IP, and 8 per 15 minutes per username (reset after a successful login) |
| Password change limit | 5 attempts per 15 minutes per member |
| Error messages | Login always says "Invalid username or password." so it does not reveal whether a username exists |
| Rate limiter failure | Fails closed: if the limiter cannot be reached, the attempt is refused |

Rate-limit counters live in `private.rate_limits` (fixed window). They are shared by all server instances and reachable only with the service role. The client IP comes from `x-forwarded-for`, which Vercel sets at its edge.

## Sessions and route protection

- `@supabase/ssr` stores the session in HTTP-only cookies. `src/proxy.ts` refreshes it on each request with `getClaims()`.
- Signed-out visitors who open a protected route are redirected to `/login?next=<path>`. After login, `next` is honoured only if it is a same-origin relative path (`safeNextPath`), which prevents open redirects.
- Server pages call `requireUser`, `requireOnboardedUser` or `requireAdmin`. Suspended members are redirected to `/suspended`, and the database refuses every action from them (`require_active_user`).
- The admin role can be changed only with the service role (`npm run make-admin -- <username>`). Clients cannot write `role`, `account_status`, ratings or counters (column-level grants).

## Password change

Settings → Change password. The current password is checked with a separate, cookie-less client so the browser session is not disturbed. Then the password is updated and other devices are signed out.

## Forgotten passwords

There is no recovery flow, and the UI does not pretend there is one. This is stated on the registration page, in Settings and in Help. If a member is still signed in, they can change their password. Otherwise an operator with service-role access can set a new password for a verified member from the Supabase dashboard (Authentication → Users). That is an operational process outside the app.

## Account deletion

Settings → Delete account requires typing the username and the password. The server then:

1. verifies both,
2. calls `prepare_account_deletion()` to cancel open requests, sessions and queue entries (the other members are notified),
3. removes the member's avatar files,
4. deletes the auth user. The profile and owned rows cascade; shared history keeps the row with the member reference set to `NULL`.
