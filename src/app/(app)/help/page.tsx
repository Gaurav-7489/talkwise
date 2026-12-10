import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Help & support" };

const FAQ: { group: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    group: "Getting started",
    items: [
      {
        q: "How does TalkWise work?",
        a: "Add the topics you want to learn and the topics you can teach. Find a helper on Discover or with Smart matching, send a learning request, and when it is accepted you get a session with chat and, if configured, voice and video calls.",
      },
      {
        q: "How do I become a helper?",
        a: (
          <>
            Add teaching topics with your skill level on your <Link href="/profile/edit" className="text-primary underline">profile</Link>, then switch
            on availability on the overview page. Learners can then find you and send requests.
          </>
        ),
      },
      {
        q: "How are helpers ranked in Smart matching?",
        a: "Helpers must teach the topic. They are then scored out of 100 on availability, skill level compared with yours, shared language, rating (new helpers get a neutral score), recent activity, and a fairness adjustment so the same few helpers are not overloaded. The breakdown is shown on every result.",
      },
    ],
  },
  {
    group: "Requests and sessions",
    items: [
      { q: "How long does a request stay open?", a: "Requests for right now expire after 24 hours; scheduled requests expire at the requested time. You can cancel a pending request at any time." },
      {
        q: "When can I start a session?",
        a: "Either participant can start a scheduled session from 15 minutes before its scheduled time. Starting a call also starts the session. If nobody shows up, you can mark it as a no-show 10 minutes after the scheduled time.",
      },
      { q: "How is my learning time measured?", a: "From the moment a session is started until it is completed. Cancelled and no-show sessions are not counted." },
      { q: "Can I change feedback?", a: "No. Feedback can be submitted once per completed session, and you cannot rate yourself." },
    ],
  },
  {
    group: "Calls",
    items: [
      {
        q: "My camera or microphone does not work",
        a: "Allow camera and microphone access for this site in your browser's settings, close other apps that may be using the device, then turn it on again from the call controls. Screen sharing is available in desktop browsers.",
      },
      { q: "Are calls recorded?", a: "No. TalkWise does not record calls." },
      { q: "Calls are unavailable", a: "Voice and video calls need a LiveKit server configured by the administrator. Chat always works." },
    ],
  },
  {
    group: "Account and safety",
    items: [
      {
        q: "I forgot my password",
        a: "TalkWise does not store an email address or phone number, so passwords cannot be reset by email. Keep your password somewhere safe. If you are still signed in, you can change it in Settings.",
      },
      {
        q: "How do I block or report someone?",
        a: "Use Block or Report on their profile or in a session. Blocking stops discovery, requests, messages and calls between you and cancels your open sessions with them. Reports are reviewed by administrators.",
      },
      { q: "How do I delete my account?", a: "Go to Settings → Delete account. You will be asked to type your username and password. Deletion cannot be undone." },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Help & support" description="Answers to common questions about using TalkWise." />
      <div className="space-y-6">
        {FAQ.map((g) => (
          <Card key={g.group}>
            <CardHeader>
              <CardTitle className="text-base">{g.group}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y p-0">
              {g.items.map((item) => (
                <details key={item.q} className="group px-6 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="pt-2 pb-1 text-sm text-muted-foreground">{item.a}</div>
                </details>
              ))}
            </CardContent>
          </Card>
        ))}
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            Something wrong with another member? Use <strong className="text-foreground">Report</strong> on their profile or session so an administrator
            can review it. For anything else, read our <Link href="/terms" className="text-primary underline">terms</Link> and{" "}
            <Link href="/privacy" className="text-primary underline">privacy notice</Link>.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
