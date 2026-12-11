# API documentation

> **Note:** this document describes the original Supabase/LiveKit design. The submitted build removed that backend: it uses a single configured username and password (see [AUTHENTICATION.md](AUTHENTICATION.md)) and sample data stored in the browser. The design is kept here for reference.

TalkWise has three kinds of server interface:

1. **Server actions** (Next.js) for authentication and account management
2. **One HTTP route**, `/api/livekit/token`
3. **Postgres functions** called through Supabase RPC with the member's session

Every function raises a short error code (for example `duplicate_request`) on failure. The UI maps codes to messages in `src/lib/errors.ts`. Unknown errors are shown as a generic message, so internal details never reach the member.

## Server actions (`src/lib/auth/actions.ts`)

| Action | Input | Behaviour |
| --- | --- | --- |
| `registerAction` | `username`, `password` | Validates (username 3–20 `[a-z0-9_]` starting with a letter, not reserved; password 8–72 with a letter and a number). Rate limit 5 per hour per IP. Creates the auth user with the service role, signs in, redirects to `/onboarding`. |
| `loginAction` | `username`, `password`, `next` | Rate limits 30 per 10 minutes per IP and 8 per 15 minutes per username (reset on success). Generic "Invalid username or password." Suspended accounts are signed out. Redirects only to relative paths. |
| `logoutAction` | none | Signs out this device |
| `changePasswordAction` | `currentPassword`, `newPassword`, `confirmPassword` | Verifies the current password without touching cookies, updates it and signs out other devices. 5 attempts per 15 minutes. |
| `deleteAccountAction` | `username` (typed confirmation), `password` | Verifies both, cancels open activity (`prepare_account_deletion`), removes avatar files, deletes the auth user, redirects to `/?deleted=1` |

## HTTP route

### `POST /api/livekit/token`

Request body: `{ "callId": "<uuid>" }`

| Status | Body | When |
| --- | --- | --- |
| 200 | `{ token, url, room, callType }` | The caller is a participant of the call, the call is `accepted`, the session is `active` and the caller's account is active |
| 400 | `{ error: "invalid_input" }` | Malformed body |
| 401 | `{ error: "not_authenticated" }` | No session |
| 403 | `{ error: "account_suspended" }` | Suspended account |
| 404 | `{ error: "call_not_found" }` | Not a participant, or the call does not exist (RLS hides it) |
| 409 | `{ error: "call_not_active" \| "session_not_active" }` | Call or session not in a joinable state |
| 503 | `{ error: "livekit_not_configured" }` | LiveKit settings are missing |

Tokens are scoped to the session's room (`tw-…`) with publish and subscribe rights, have no recording rights, and expire after 2 hours. Responses are `Cache-Control: no-store`.

## Postgres functions (RPC)

All functions require a signed-in, active member unless noted. "Notifies" means a row is inserted in `notifications`, which reaches the recipient in real time.

### Profiles and discovery

| Function | Arguments | Returns / effect |
| --- | --- | --- |
| `complete_onboarding()` | none | Marks onboarding done; requires at least one topic |
| `get_profile(p_username)` | username | Profile JSON with topics, languages, online status and recent feedback; `null` if the person blocked you |
| `discover_helpers(...)` | `p_search`, `p_category`, `p_topic_id`, `p_skill_level`, `p_language`, `p_available_only`, `p_online_only`, `p_min_rating`, `p_sort`, `p_limit`, `p_offset` | Discoverable, active helpers, excluding blocked pairs |
| `find_matches(...)` | `p_topic_id`, `p_skill_level`, `p_language`, `p_method`, `p_immediate`, `p_limit` | Ranked helpers with score breakdown (see below) |
| `join_matching_queue(...)` / `leave_matching_queue(id)` | topic and criteria | Queue entry; when a matching helper becomes available, up to 3 of the oldest waiting learners are notified |
| `topic_overview()` | none | Active topics with helper and learner counts |
| `get_online_status(p_user_ids)` | uuid[] | Online flags that respect privacy settings |
| `touch_last_seen()` | none | Presence heartbeat |

**Matching score (maximum 100).** The helper must teach the topic (hard filter). Points: availability 20; skill gap 20 (helper above the learner's level), 12 (same level) or 0; shared language 15; rating (average ÷ 5) × 20, or 12 for helpers without ratings; activity 15 / 10 / 5 by recency; fairness −min(10, 2 × pending + requests in the last 24 hours).

### Requests and sessions

| Function | Effect |
| --- | --- |
| `create_match_request(p_helper_id, p_topic_id, p_learning_objective, p_communication_method, p_requested_time)` | Validates topic, availability ("now" needs an available helper; scheduled times are 5 minutes to 60 days ahead), blocks and duplicates; maximum 10 pending. Notifies the helper. |
| `respond_to_request(p_request_id, p_accept)` | Helper only. Locks the row, checks expiry, busy state and ±59-minute schedule conflicts, creates the session and conversation, and cancels the learner's other pending requests for the topic. Returns the session id. |
| `cancel_request(p_request_id)` | Learner only, while pending |
| `start_session(id)` | Either participant, from 15 minutes before the scheduled time |
| `complete_session(id)` | Active sessions; ends live calls, updates the helper's count, asks both for feedback |
| `cancel_session(id)` / `mark_session_no_show(id)` | Scheduled sessions (no-show from 10 minutes after the start time) |
| `update_session_notes(id, p_notes)` | Up to 5000 characters |
| `submit_feedback(p_session_id, p_rating, p_helpfulness, p_communication_quality, p_comment)` | Completed sessions, once per participant. The helper's rating is the average of feedback received as a helper. |
| `my_progress()` | Totals, learning and helping time, 8-week weekly series, per-topic breakdown |
| `unread_counts()` | `{ messages, notifications, requests }` |
| `run_maintenance()` | Expiry, missed calls, reminders and no-shows (idempotent) |

### Messaging

| Function / table | Effect |
| --- | --- |
| `INSERT messages` | Allowed for conversation members when `can_message` holds (both active and not blocked). A trigger updates `last_message_at` and notifies once per unread conversation. |
| `mark_conversation_read(id)` | Updates `last_read_at` (read receipts) and clears message notifications |
| `list_conversations(p_search)` | Conversations with last message, unread count, other member and session |
| `get_conversation(id)` | One conversation for the chat page |

### Calls

| Function | Effect |
| --- | --- |
| `start_call(p_session_id, p_call_type)` | Voice or video; starts a scheduled session; one live call per session; notifies the callee |
| `respond_to_call(p_call_id, p_accept)` | Callee only, within 45 seconds |
| `end_call(p_call_id)` | Either participant; a ringing call becomes `cancelled`, an accepted one `ended` |

### Safety

| Function | Effect |
| --- | --- |
| `block_user(id)` / `unblock_user(id)` | Blocking cancels pending requests and open sessions between the pair and hides each from the other |
| `list_blocked_users()` | For Settings |
| `submit_report(p_reported_user_id, p_reason, p_description, p_session_id, p_conversation_id)` | Up to 10 a day |
| `prepare_account_deletion()` | Cancels open requests, sessions and queue entries before deletion |

### Administration (admin role required; returns `forbidden` otherwise)

| Function | Effect |
| --- | --- |
| `admin_stats()` | Totals, 14-day daily series, newest members, top topics |
| `admin_list_users(p_search, p_status, p_limit, p_offset)` | Paged member list |
| `admin_set_account_status(p_user_id, p_status, p_reason)` | Suspend or reactivate with a reason. Suspension cancels the member's open activity and notifies affected members. Admins cannot moderate themselves. |
| `admin_list_reports(p_status, …)` / `admin_update_report(p_report_id, p_status, p_note)` | Review reports. Admins cannot handle reports involving themselves. |
| `admin_save_topic(p_id, p_name, p_category, p_description, p_is_active)` | Create (`p_id = null`) or update a topic |
| `admin_list_moderation_logs(p_limit, p_offset)` | Audit log |

Service role only: `hit_rate_limit`, `reset_rate_limit`.
