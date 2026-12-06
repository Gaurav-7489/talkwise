# Teacher demonstration

For the hosted demonstration, use the private setup file delivered separately; it contains clearly labelled demonstration accounts and real backend configuration. Their reserved email addresses cannot receive recovery mail. Normal public registration/recovery still needs SMTP and production redirect configuration.

For a new project, prepare two confirmed Supabase accounts in separate browser profiles or two devices. Do not share one browser session between the accounts. Use a dedicated project; both accounts and their activity must be real database records. Keep a third account for the privacy demonstration if possible.

1. Open the landing page on desktop and a phone. Explain that TalkWise connects people to learn a particular topic together.
2. Register or sign in as a learner. Complete the name, introduction, learning topics, modes and availability. Show that a refresh retains the session.
3. In the other browser, sign in as a helper. Choose Helper or Both, add JavaScript expertise, enable Text, and turn availability on.
4. Search for the helper from the learner browser. Open their profile and request a session on “Understanding JavaScript promises.” Add a short description.
5. Open Requests in the helper browser. Accept. Both accounts now have the same learning session and a private conversation.
6. Send a question from the learner and an explanation from the helper. Verify delivery in both directions without manually reloading. Refresh to demonstrate persistence.
7. In a third signed-in account, paste the room URL. Confirm that session details cannot be read. Also demonstrate that only the helper can accept incoming requests.
8. Complete the session. Both accounts see completion, and new messages are blocked. Save a rating and optional comment. The conversation remains in history.
9. Demonstrate the queue using a fresh unblocked learner/helper pair: same topic, same mode, opposite intent, both available. The first waits; the second creates the match. Show cancellation before a match as well.
10. Show report submission and blocking. Explain that reports go to manual project-administrator review, and blocking closes shared active sessions and prevents future contact. Unblock in Settings if you need to reuse the pair.
11. For voice/video, configure LiveKit first, use HTTPS, grant device permissions, and test mute, camera controls, leaving, permission denial and a disconnected network. If the service is not configured, present the honest setup message and demonstrate text instead.
12. Log out, then try `/app` again. It must redirect to login.

## A short explanation for viva

The UI uses Next.js, React, TypeScript and Tailwind. Validated API routes run on the server. Supabase manages authentication, PostgreSQL, private avatar storage and Realtime updates. PostgreSQL RLS restricts data to its owner or session participants. Matching and request acceptance are transactions so they cannot create half-finished sessions. LiveKit handles WebRTC signaling and media when configured.

## Be clear about evidence

Show only verification that actually ran. Local PostgreSQL tests cover SQL workflows and permissions; they do not prove hosted email, storage, Realtime or calls. The Playwright live test is skipped until explicit dedicated test credentials are provided. Do not describe a missing provider as a working call feature.
