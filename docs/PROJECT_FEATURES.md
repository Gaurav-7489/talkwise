# Project features

What the submitted build does. **Working** means the feature really works with the data in your browser. **Simulated** means the other side of an interaction is played by the app, because it would need other real users or external services. Simulated features carry a dashed yellow *Simulated* label in the interface.

## Sign-in

| Feature | Status | Details |
| --- | --- | --- |
| Sign in with username and password | Working | Checked on the server against the configured account; inline error for wrong or missing details |
| Protected pages | Working | Every app page needs a valid signed session cookie; visitors are sent to sign in and returned to the page they wanted |
| Log out | Working | Account menu, sidebar button or Settings |
| Public pages | Working | About, Privacy and Terms are open without signing in |

## Member features

| Feature | Status | Details |
| --- | --- | --- |
| Dashboard | Working | Greeting, availability switch, next session, statistics, upcoming sessions, recommendations, conversations, new requests, weekly chart, activity |
| Topics | Working | Catalogue by category; add a topic to learn or teach |
| Discover | Working | Search, category, topic, level, language, availability, online and rating filters, sorting |
| Smart match | Working | Transparent score out of 100 with the reasons for each match |
| Profiles | Working | View members; edit your own profile, topics, levels and languages |
| Requests | Working · Simulated | Send, accept, decline, cancel and reschedule are working. Partners accepting your requests, and new incoming requests, are simulated |
| Messaging | Working · Simulated | Writing and storing messages, unread counts and search are working. Partner replies, typing indicators and read receipts are simulated |
| Sessions | Working | Start, live timer, shared notes and agenda, complete, cancel, feedback |
| Voice and video calls | Simulated | Ringing, timer, mute, camera, screen-share and leave controls. Your own camera preview is real if you allow it; nothing is transmitted |
| Feedback and ratings | Working · Simulated | Giving feedback is working; feedback you receive is simulated |
| Progress | Working | Totals, learning and helping time, 8-week chart, per-topic breakdown, streak |
| Notifications | Working | Bell menu and page, mark read, mark all read |
| Settings | Working | Theme, privacy and notification switches, blocked members, data export, reset |
| Block and report | Working | Blocking hides a member; reports appear in Administration |

## Administration

| Feature | Status | Details |
| --- | --- | --- |
| Overview | Working | Platform figures and daily activity chart |
| Users | Working | Search, suspend, restore, change role |
| Reports | Working | Review, resolve, dismiss |
| Topics | Working | Add, edit, enable and disable topics |
| Audit log | Working | Every admin action is recorded |

## Demo tools

The yellow *Demo mode* bar has **Demo tools** to trigger an incoming request, video call or voice call during a presentation, and to reset all data to the original sample data.
