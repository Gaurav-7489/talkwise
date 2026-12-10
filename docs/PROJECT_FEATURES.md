# Project features

Status key: ✅ implemented and covered by automated tests · ☑️ implemented and checked manually · ⚠️ implemented but needs external services to verify.

## Public pages

| Page | Status | Notes |
| --- | --- | --- |
| Landing `/` | ☑️ | Product story, how it works and topic categories. Platform figures are live counts from the database and are hidden when there is no data, so nothing is invented. |
| About, Privacy, Terms | ☑️ | Plain-language content that matches what the app does |
| Login, Register | ✅ | Username and password only |
| 404, error, loading, unauthorized, suspended | ☑️ | Consistent state screens |

## Member features

| Feature | Status | Details |
| --- | --- | --- |
| Registration and login | ✅ | Validation, reserved names, rate limits, generic errors, safe redirects |
| Onboarding | ✅ | Profile, learn topics, teach topics with skill level, languages, availability |
| Dashboard | ☑️ | Availability toggle, real stats, upcoming sessions, pending requests, recent conversations and activity |
| Topics | ☑️ | Catalogue by category with real helper and learner counts |
| Discover | ✅ | Search, category, topic, skill, language, availability, online and rating filters, sorting, pagination |
| Smart matching | ✅ | Transparent score out of 100 with its breakdown; waiting queue with notifications |
| Public profiles | ✅ | Topics, languages, ratings (with a "new helper" state), recent feedback, request, block and report |
| Requests | ✅ | Received, sent and history; accept, decline and cancel; expiry; atomic acceptance |
| Messaging | ✅ | Real time, unread counts, read receipts, typing indicator, presence, search, pagination, retry and discard for failed messages |
| Sessions | ✅ | Start (from 15 minutes before), complete, cancel, no-show, shared notes, live timer, embedded chat |
| Voice and video calls | ⚠️ | Signalling and token security are tested; media needs a LiveKit server. Mute, camera, screen share, full screen, connection status, reconnection, device-permission errors, retry, no recording |
| Feedback | ✅ | Overall, helpfulness and communication ratings plus a comment; once per participant; no self-rating |
| Progress | ✅ | Totals, learning and helping time, 8-week chart (with a table view), per-topic breakdown |
| Notifications | ☑️ | Real-time toasts and badges, list with an unread filter, mark all read, delete, per-type preferences |
| Profile editing | ☑️ | Display name, bio, avatar upload (JPEG, PNG or WebP up to 2 MB), topics, languages |
| Settings | ☑️ | Availability, notifications, privacy (discoverable, online status), theme, blocked members, password change, logout, account deletion |
| Help | ☑️ | FAQ that matches the actual rules |
| Blocking and reporting | ✅ | Blocking cancels shared activity and hides both members from each other; reports are limited to 10 a day |

## Administration

| Feature | Status | Details |
| --- | --- | --- |
| Overview | ✅ | Live totals, 14-day charts, top topics, newest members |
| Users | ✅ | Search, status filter, pagination, suspend and reactivate with a required reason |
| Reports | ✅ | Status filter, review with a note, suspend the reported member; no self-moderation |
| Topics | ☑️ | Create, edit, activate and deactivate, with usage counts |
| Audit log | ✅ | Every admin action with its reason |

## Cross-cutting

| Area | Status | Details |
| --- | --- | --- |
| Security | ✅ | RLS on every table, column-level grants, `SECURITY DEFINER` functions with fixed `search_path`, private realtime channels, server-only service key, security headers |
| Accessibility | ☑️ | Skip link, landmarks, labelled controls, keyboard support, focus styles, `aria-live` for chat and calls, reduced-motion support, table alternative for charts |
| Responsive design | ☑️ | Collapsible desktop sidebar, mobile drawer and bottom navigation |
| Themes | ☑️ | Light, dark and system, using the specified palette and the Geist font |
| Timezones | ☑️ | Times are stored in UTC and shown in the viewer's timezone |

## Deliberately not included

- Email, SMS, OTP, magic links, social login and CAPTCHA, as the brief requires
- Password recovery by email (impossible without an email address; documented in [AUTHENTICATION.md](AUTHENTICATION.md))
- Call recording
