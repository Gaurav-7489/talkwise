import Link from "next/link";
import { Logo } from "@/components/ui";
export default function Privacy() {
  return (
    <main id="main" className="content-prose">
      <Logo />
      <h1>Your privacy on TalkWise</h1>
      <p>
        TalkWise is an academic peer-learning project. Completed profiles are
        visible to signed-in participants who are not blocked.
      </p>
      <h2>Information we store</h2>
      <p>
        Account credentials use Supabase Auth. Profile information, learning
        requests, queue entries, sessions, messages, feedback, blocks, and
        reports are stored in PostgreSQL. Profile photos use private storage and
        temporary access links.
      </p>
      <h2>Who can see what</h2>
      <p>
        Conversation history and requests are restricted to their participants.
        Your email is not part of your discoverable profile. Feedback and
        reports are visible to their author and authorized database
        administrators.
      </p>
      <h2>Voice and video</h2>
      <p>
        When configured, LiveKit handles live media. TalkWise does not implement
        call recording. Your browser asks for microphone and camera permission.
        Only members of an active session can request a room access token.
      </p>
      <h2>Your choices</h2>
      <p>
        Edit your profile, disable availability, end a session, or block a
        participant in your workspace. Unblocking does not reopen completed
        sessions. For account deletion or a data request, contact the project
        administrator through your college demonstration coordinator.
      </p>
      <h2>Use care</h2>
      <p>
        Avoid sharing passwords, financial information, or sensitive personal
        information in a learning session. This student MVP is intended for peer
        learning.
      </p>
      <Link href="/" className="text-link">
        Return to TalkWise
      </Link>
    </main>
  );
}
