# Scope and architecture

Primary source: the four-page `talkwise_synopsis.pdf` supplied by the user. Project: TalkWise. Student: Ritika Sharma, BU2024UGBCA182, BCA third year / fifth semester, Bahra University. Guide: Mr. Ankaj Kaushal. The earlier file named `talkwise-report.pdf` was an unrelated multimedia assignment and was not used as requirements.

## Requirements traceability

| Synopsis module        | Implementation                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication/profile | Supabase Auth, SSR cookie refresh, server identity checks, onboarding, Settings, private avatars                                                  |
| Topic/intent           | PostgreSQL taxonomy, learning/helper intent, expertise, preferred modes and availability                                                          |
| Matching/queue         | `join_queue` RPC with topic/mode advisory lock, opposite intent, expertise checks, row locking, expiry and cancellation                           |
| Learning room/messages | Session and conversation records, participant RLS, persistent messages, filtered Realtime, cursor history, completion                             |
| Voice/video            | LiveKit room-scoped token API, media permissions, real controls, connection state; requires external configuration                                |
| Feedback/safety        | Completed-session feedback, own reports, block/unblock, session closure and future-contact exclusion                                              |
| Data management        | Foreign keys, checks, indexes, explicit grants, per-table RLS, private business functions; administrator access through authorized Supabase tools |
| Testing/deployment     | TypeScript, ESLint, PostgreSQL tests, Playwright API/UI/live-service tests, Next production build, Vercel setup                                   |

The detailed text brief adds discovery, direct helper requests, notifications, recovery and richer profiles. Those are retained. The synopsis specifically selects LiveKit, so custom browser-to-browser signaling is not implemented. No extra TURN credential is necessary when using a properly configured LiveKit Cloud project; self-hosted LiveKit needs its own network/TURN setup.

## Layers

The App Router serves public pages and an authenticated `/app` workspace. Client components call `/api/*`. A single catch-all route dispatches to separate authentication, profile, learning, message and media modules. Every private request verifies its user through `getUser()`. Server code uses that user’s JWT, never a service-role credential. Proxy handles refresh; it is not the only authorization boundary.

PostgreSQL is the source of truth. Requests/queue matching create both the session and its conversation in a transaction. The session’s `learner_id` and `helper_id` are the two canonical participants; a redundant `session_participants` table is unnecessary for this two-person MVP.

```mermaid
flowchart TD
  UI["Next.js interface"] --> API["Validated API routes"]
  API --> Auth["Supabase Auth"]
  API --> DB["PostgreSQL and RLS"]
  UI --> RT["Supabase Realtime"]
  DB --> RT
  API --> Token["LiveKit token service"]
  Token --> Media["LiveKit voice and video"]
  UI --> Media
```

## Data access

| Entity                   | Read                                             | Mutate                                                  |
| ------------------------ | ------------------------------------------------ | ------------------------------------------------------- |
| topics                   | Public taxonomy                                  | Administrator                                           |
| profiles / user_skills   | Own or nonblocked completed profiles / expertise | Own profile through validated RPC                       |
| learning_requests        | Learner and helper                               | RPC: learner create/cancel; helper accept/reject        |
| sessions / conversations | Participants                                     | Authorized atomic lifecycle RPCs                        |
| messages                 | Conversation participants                        | Sender insert only, in an active unblocked conversation |
| match_queue              | Owner                                            | Matching/cancellation RPCs                              |
| feedback                 | Author and database administrators               | Own completed session, one response per user/session    |
| blocks                   | Blocker                                          | Own block RPC or own unblock/delete                     |
| reports                  | Reporter and database administrators             | Reporter must be a session participant                  |
| notifications            | Recipient                                        | Recipient may update only `read_at`                     |
| avatar objects           | Owner or authorized completed-profile readers    | Own UUID folder; supported image types, maximum 3 MB    |

All application tables enable RLS, including the public taxonomy. Privileged functions live in the non-exposed `private` schema, have an empty search path, explicit execute grants, and identity/ownership checks. The Auth trigger and session factory have no client execute grant. Public RPC wrappers are SECURITY INVOKER. No authorization decision uses editable JWT user metadata. Reports/feedback are never exposed as public helper statistics.

## Matching and messaging details

The matching operation serializes a topic/mode pair with an advisory transaction lock, claims the earliest compatible opposite-intent row, and updates both entries and creates a learning room in the same transaction. Repeated identical waiting joins return the same entry. The client observes the row through Realtime with polling fallback. Expiry is enforced while matching and represented on reads; there is no cron requirement.

Messages have client-generated UUIDs for safe retries, database-controlled timestamps, a 4,000-character maximum, sender checks, participant-only history, and read-only completed sessions. Realtime subscriptions are backed by the same RLS. History uses timestamp + UUID cursors to avoid tied-timestamp gaps; polling catches up missed events in batches. The app renders message text as escaped React text.

## Operational limits

No automated moderation, abuse-rate protection, disaster-recovery workflow, production monitoring, hard token revocation, or independent audit is claimed. A dedicated test project is required for write-enabled integration tests. Hosted Auth, Realtime, object delivery, SMTP and media must be verified against actual configured services. A successful local SQL/build check does not prove those external services work.
