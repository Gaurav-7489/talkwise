# System architecture

> **Note:** this document describes the original Supabase/LiveKit design. The submitted build removed that backend: it uses a single configured username and password (see [AUTHENTICATION.md](AUTHENTICATION.md)) and sample data stored in the browser. The design is kept here for reference.

## Overview

TalkWise is one Next.js application backed by Supabase. It has no separate API server. Pages are React Server Components that read data with the signed-in member's own Supabase session, so Row Level Security applies to every query. Interactive parts are client components that call Postgres functions (RPC) or insert rows directly where the database policy allows it. Real-time updates come from Supabase Realtime, and media for calls flows through LiveKit.

```mermaid
flowchart LR
  subgraph Browser
    RSC[Server-rendered pages]
    CC[Client components]
    LK[LiveKit client]
  end
  subgraph Vercel["Next.js on Vercel"]
    PX[proxy.ts<br/>session refresh + route guard]
    SA[Server actions<br/>register / login / password / delete]
    API["/api/livekit/token"]
    SSR[Server components]
  end
  subgraph Supabase
    AUTH[Auth<br/>synthetic identifiers]
    PG[(Postgres<br/>RLS + SECURITY DEFINER RPCs)]
    RT[Realtime<br/>postgres_changes + private broadcast]
    ST[Storage<br/>avatars]
    CRON[pg_cron maintenance]
  end
  LKS[LiveKit server]

  Browser -->|HTTPS| PX --> SSR --> PG
  CC -->|RPC / RLS-checked writes| PG
  CC <-->|websocket| RT
  CC --> ST
  SA -->|service role, server only| AUTH
  SA --> PG
  CC --> API -->|membership check with member session| PG
  API -->|signed JWT, 2h| CC
  LK <-->|WebRTC| LKS
  CRON --> PG
```

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routing and guard | `src/proxy.ts`, `src/lib/supabase/proxy.ts` | Refreshes the auth cookie, sends signed-out visitors to `/login?next=…` and signed-in members away from `/login` and `/register` |
| Page guards | `src/lib/auth/session.ts` | `requireUser`, `requireOnboardedUser`, `requireAdmin`; suspended members go to `/suspended` |
| Auth adapter | `src/lib/auth/actions.ts` | Username to synthetic identifier, rate limiting, generic errors, password change, account deletion |
| Data access | Supabase JS clients | Browser client (anon key plus member JWT), server client (cookies), admin client (service role, server only) |
| Business rules | `supabase/migrations/*_functions.sql` | Matching, requests, sessions, calls, feedback, blocking, reports, admin; every rule runs in the database |
| Realtime | `LiveProvider`, `ChatPanel`, `CallController` | Notifications, counts, incoming calls, chat, typing and presence |
| Media | `src/app/api/livekit/token`, `src/components/calls` | Token issuing and the call room UI |

## Request lifecycle

```mermaid
sequenceDiagram
  autonumber
  actor L as Learner
  actor H as Helper
  participant DB as Postgres (RPC)
  participant RT as Realtime
  L->>DB: create_match_request(helper, topic, objective)
  DB-->>DB: validate topic, availability, blocks, duplicates, max 10 pending
  DB->>RT: notifications INSERT (request_received)
  RT-->>H: toast + badge
  H->>DB: respond_to_request(id, accept=true)
  DB-->>DB: lock row FOR UPDATE, check expiry, busy, schedule conflict
  DB-->>DB: create session + conversation, cancel learner's other requests for the topic
  DB->>RT: notifications INSERT (request_accepted)
  RT-->>L: toast "View"
  L->>DB: start_session
  L->>DB: INSERT messages (RLS: member and can_message)
  DB->>RT: messages INSERT
  RT-->>H: message appears; read receipt via conversation_members.last_read_at
  H->>DB: complete_session
  DB->>RT: feedback_reminder to both
```

## Calls

```mermaid
sequenceDiagram
  autonumber
  actor A as Caller
  actor B as Callee
  participant DB as Postgres
  participant API as /api/livekit/token
  participant LK as LiveKit
  A->>DB: start_call(session, video)
  DB-->>B: calls INSERT via Realtime, incoming-call dialog
  B->>DB: respond_to_call(accept)
  DB-->>A: calls UPDATE (accepted)
  A->>API: POST {callId}
  B->>API: POST {callId}
  API->>DB: read call + session with the member's session (RLS)
  API-->>A: JWT for room tw-… (2h)
  API-->>B: JWT
  A->>LK: connect
  B->>LK: connect
  A->>DB: end_call → status ended → B disconnects
```

Calls ring for 45 seconds, then the maintenance job marks them `missed`. Only one ringing or accepted call can exist per session (partial unique index).

## Background maintenance

`private.run_maintenance()` runs every minute through `pg_cron` when it is available. The app also triggers it on page loads and every five minutes from the browser, so behaviour does not depend on cron. It:

- expires pending requests and queue entries
- marks unanswered calls as missed and ends calls left open for more than 6 hours
- sends 30-minute session reminders
- marks sessions as no-shows when nobody started them within 12 hours

## Online status

The browser calls `touch_last_seen()` every 60 seconds while the tab is visible. A member counts as online when `last_seen_at` is within the last 2 minutes and they have not hidden their online status. `last_seen_at` itself is not readable by other members (column-level grant).

## Design decisions

- **Database-enforced rules.** All multi-step state changes are single transactional functions. The UI cannot skip a check, and races (for example two accepts at once) are resolved by row locks.
- **No email anywhere.** Supabase Auth stores a synthetic identifier `username@auth.talkwise.invalid`. The `.invalid` TLD is reserved, so nothing can ever be delivered to it. See [AUTHENTICATION.md](AUTHENTICATION.md).
- **Graceful degradation.** Without LiveKit settings, calls show a configuration notice and chat keeps working. Without `pg_cron`, maintenance runs opportunistically.
- **Times.** Stored as `timestamptz` and rendered in the viewer's timezone on the client.
