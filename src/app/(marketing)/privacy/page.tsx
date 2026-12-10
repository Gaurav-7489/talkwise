import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy policy" intro="What TalkWise stores, why, and who can see it.">
      <section className="space-y-3">
        <h2>Information you provide</h2>
        <ul>
          <li>A username and a password. Passwords are hashed by the authentication service and never stored in plain text.</li>
          <li>Profile details you choose to add: display name, picture, bio, topics, skill levels and languages.</li>
          <li>Content you create: learning requests, messages, session notes, feedback and reports.</li>
        </ul>
        <p>TalkWise does not ask for an email address, phone number or any social login.</p>
      </section>
      <section className="space-y-3">
        <h2>Information created while you use TalkWise</h2>
        <ul>
          <li>Session records such as start and end times, used to calculate durations and your progress.</li>
          <li>A “last active” timestamp, used to show online status (you can hide it in Settings) and to improve matching.</li>
          <li>Notifications generated for you.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Calls</h2>
        <p>
          Voice and video calls are relayed by a real-time media service and are not recorded. Only participants of a
          session can obtain access to its call room.
        </p>
      </section>
      <section className="space-y-3">
        <h2>Who can see what</h2>
        <ul>
          <li>Signed-in members can see public profile details (display name, username, bio, topics, ratings).</li>
          <li>Messages and sessions are visible only to their participants.</li>
          <li>Reports are visible only to the reporter (status) and to administrators. The reported member is not told who reported them.</li>
          <li>Database access rules enforce these limits on the server, not just in the interface.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Deleting your account</h2>
        <p>
          You can delete your account from Settings. Your profile, topics, preferences and notifications are removed. Records
          shared with another member, such as past sessions and messages, remain for that member but are no longer linked to
          your profile.
        </p>
      </section>
    </ProsePage>
  );
}
