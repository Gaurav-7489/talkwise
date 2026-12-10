import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <ProsePage title="Terms of use" intro="The rules that keep TalkWise useful and respectful for everyone.">
      <section className="space-y-3">
        <h2>Your account</h2>
        <ul>
          <li>You are responsible for keeping your password safe. TalkWise has no email-based password recovery.</li>
          <li>Do not share your account or impersonate another person.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Community rules</h2>
        <ul>
          <li>Be respectful. Harassment, hate speech and threats are not allowed.</li>
          <li>Do not send spam, advertising or unsolicited commercial offers.</li>
          <li>Represent your skills honestly in your profile.</li>
          <li>Do not share content you do not have the right to share.</li>
          <li>Do not attempt to access other members’ data or disrupt the service.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>Moderation</h2>
        <p>
          Administrators may review reports and suspend accounts that break these rules. Suspended accounts cannot use the
          platform. Moderation actions are logged.
        </p>
      </section>
      <section className="space-y-3">
        <h2>No guarantees</h2>
        <p>
          Help on TalkWise comes from other members. It is offered in good faith but is not professional advice, and the
          service is provided as is.
        </p>
      </section>
    </ProsePage>
  );
}
