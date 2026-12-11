import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ChevronDown, FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Help & support" };

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="font-medium text-primary underline-offset-2 hover:underline">
    {children}
  </Link>
);

const WORKING = [
  "Sign-in and sign-out with a username and password, checked on the server",
  "Every page and navigation, protected by the sign-in",
  "Search, Discover filters, Topics and Smart match scoring",
  "Sending, accepting, declining, cancelling and rescheduling requests",
  "Sessions: start, timer, notes, agenda, complete, feedback",
  "Writing messages, profile editing, settings, notifications, progress charts",
  "Administration: users, reports, topics and the audit log",
];

const SIMULATED = [
  "Other members and their replies, typing and read receipts",
  "Other members accepting your requests and sending you requests",
  "Voice and video calls (only your own camera preview is real; nothing is transmitted)",
  "Feedback and ratings you receive from partners",
  "“Online now” presence of other members",
];

const FAQ: { group: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    group: "About this demo",
    items: [
      {
        q: "What is real and what is simulated?",
        a: (
          <>
            See the <strong>Working vs simulated</strong> panel at the top of this page. In short: sign-in, and everything you do with your own
            data, really works. What is simulated is the other side: partners&apos; replies, their accepting your requests, incoming requests and
            calls, and feedback you receive. Simulated things are marked with a dashed yellow <em>Simulated</em> label.
          </>
        ),
      },
      {
        q: "How do I sign in, sign out or change the password?",
        a: "Sign in on the sign-in page with the configured username and password. Log out from the account menu (your avatar, top right) or the button next to your name in the sidebar. The username and password are set on the server with the TALKWISE_USERNAME and TALKWISE_PASSWORD environment variables.",
      },
      {
        q: "Do calls use my camera or microphone?",
        a: "Video calls can show a preview of your own camera if you allow it. The preview never leaves your device. No audio or video is sent anywhere and nobody is actually called.",
      },
      {
        q: "How do I start over?",
        a: (
          <>
            Use <strong>Demo tools → Reset demo data</strong> in the yellow bar at the top, or the button in <L href="/settings">Settings</L>.
          </>
        ),
      },
      {
        q: "How can I show an incoming request or call?",
        a: "Open Demo tools in the yellow bar and choose an incoming request, video call or voice call.",
      },
    ],
  },
  {
    group: "Learning and helping",
    items: [
      {
        q: "How does TalkWise work?",
        a: (
          <>
            Add topics you want to learn and topics you can teach on <L href="/topics">Topics</L> or your <L href="/profile/edit">profile</L>. Find
            someone on <L href="/discover">Discover</L> or with <L href="/match">Smart match</L>, send a request, then meet over chat, voice or video.
          </>
        ),
      },
      {
        q: "How are people ranked in Smart match?",
        a: "Only people who teach your topic at your level or above are shown. They are scored out of 100 on their teaching level, rating, whether they are online, shared languages, how fast they reply and how many sessions they have helped with. Every result lists the reasons.",
      },
      {
        q: "How do sessions work?",
        a: "Accepted requests become sessions. Start a session (or join its call) to run the timer, keep shared notes and an agenda, then mark it complete. Completed sessions count towards your progress and ask for feedback.",
      },
    ],
  },
  {
    group: "Safety",
    items: [
      {
        q: "How do I block or report someone?",
        a: "Use Block or Report on their profile, in a conversation menu or on a session. Blocking stops messages and requests. Reports go to administrators, who can review them under Administration.",
      },
      { q: "Are calls recorded?", a: "No. TalkWise never records calls." },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Help & support" description="Answers to common questions, including how this demo works." />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Working vs simulated</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-success/30 bg-success/5 p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-success">
              <CheckCircle2 className="size-4" aria-hidden /> Working
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {WORKING.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-dashed border-warning/50 bg-warning-soft p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning-soft-foreground">
              <FlaskConical className="size-4" aria-hidden /> Simulated
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {SIMULATED.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Your data is sample data saved in this browser (local storage), so it survives a refresh and stays private to this device.
          </p>
        </CardContent>
      </Card>
      <div className="space-y-6">
        {FAQ.map((g) => (
          <Card key={g.group}>
            <CardHeader>
              <CardTitle className="text-base">{g.group}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y p-0">
              {g.items.map((item) => (
                <details key={item.q} className="group px-5 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="pt-2 pb-1 text-sm leading-relaxed text-muted-foreground">{item.a}</div>
                </details>
              ))}
            </CardContent>
          </Card>
        ))}
        <p className="text-sm text-muted-foreground">
          More about the project: <L href="/about">About TalkWise</L> · <L href="/terms">Terms</L> · <L href="/privacy">Privacy</L>
        </p>
      </div>
    </div>
  );
}
