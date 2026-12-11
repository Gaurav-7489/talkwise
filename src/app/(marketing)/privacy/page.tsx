import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy policy" intro="What this TalkWise build stores, where, and who can see it.">
      <section className="space-y-3">
        <h2>Signing in</h2>
        <ul>
          <li>There is a single account. Its username and password are kept in the server&apos;s configuration and are checked on the server; the password is never sent to the browser.</li>
          <li>After you sign in, the server sets a signed, HTTP-only cookie that keeps you signed in for up to 7 days. Logging out deletes it.</li>
          <li>TalkWise does not ask for an email address, phone number or any social login.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Your data</h2>
        <ul>
          <li>Profiles, requests, messages, sessions, notes, feedback and settings are sample data stored in your own browser (local storage).</li>
          <li>Nothing you type is sent to a server or shared with anyone. Clearing your browser data, or using Reset demo data, removes it.</li>
          <li>You can download a copy of your data from Settings.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Calls</h2>
        <p>
          Calls are simulated. If you allow it, a video call shows a preview of your own camera; the preview never leaves your
          device and no audio or video is recorded or transmitted.
        </p>
      </section>
    </ProsePage>
  );
}
