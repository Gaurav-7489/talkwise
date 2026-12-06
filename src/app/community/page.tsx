import Link from "next/link";
import { Logo } from "@/components/ui";
export default function Community() {
  return (
    <main id="main" className="content-prose">
      <Logo />
      <h1>A good conversation starts with care.</h1>
      <p>
        TalkWise connects peers who want to learn and help. Expertise is
        self-described; a helper is a fellow learner, not a verified
        professional.
      </p>
      <ul>
        <li>
          Ask specific questions and describe what you have already tried.
        </li>
        <li>Explain patiently. It is fine to say you do not know.</li>
        <li>Keep conversations relevant to the selected topic.</li>
        <li>
          Respect privacy. Do not record or redistribute a conversation without
          permission.
        </li>
        <li>
          Do not harass, spam, impersonate someone, or share inappropriate
          content.
        </li>
        <li>
          You can end a session at any time. Block a participant to prevent
          future contact and submit a report if needed.
        </li>
      </ul>
      <h2>Reports</h2>
      <p>
        Reports are recorded privately for the project administrator to review.
        This student MVP does not provide round-the-clock moderation.
      </p>
      <Link href="/register" className="btn">
        Join the community
      </Link>
    </main>
  );
}
