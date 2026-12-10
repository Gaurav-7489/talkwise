import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Check,
  GraduationCap,
  HandHeart,
  MessagesSquare,
  Mic,
  Search,
  ShieldCheck,
  Star,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getPublicStats } from "@/lib/public-stats";

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: GraduationCap,
    title: "Pick your topics",
    body: "Choose what you want to learn and what you can teach. Everyone on TalkWise is both a learner and a helper.",
  },
  {
    icon: Search,
    title: "Find a helper",
    body: "Search by topic, level, language and availability, or let matching suggest the best fit right now.",
  },
  {
    icon: MessagesSquare,
    title: "Talk it through",
    body: "Once a helper accepts, a session opens with chat, voice and video in one place.",
  },
  {
    icon: Star,
    title: "Reflect and grow",
    body: "Finish the session, leave honest feedback and keep track of what you have explored.",
  },
];

const benefits = [
  {
    title: "Explanations in plain words",
    body: "A peer who recently learned something often remembers exactly where it gets confusing.",
  },
  {
    title: "Teaching deepens understanding",
    body: "Explaining a topic to someone else is one of the most reliable ways to learn it properly.",
  },
  {
    title: "Questions, not lectures",
    body: "Sessions are built around your objective, so you spend time on what you actually need.",
  },
  {
    title: "Free to use",
    body: "No courses to buy and no subscriptions. Members help each other.",
  },
];

const features = [
  { icon: MessagesSquare, title: "Real-time chat", body: "Typing indicators, read receipts and full message history." },
  { icon: Mic, title: "Voice calls", body: "Talk through a problem with mute controls and a live timer." },
  { icon: Video, title: "Video and screen share", body: "Show your code, slides or notebook while you explain." },
  { icon: BellRing, title: "In-app notifications", body: "Know instantly when a request, message or call arrives." },
  { icon: CalendarClock, title: "Now or later", body: "Start a session immediately or schedule one for later." },
  { icon: ShieldCheck, title: "Safety built in", body: "Block or report members. Moderators review every report." },
];

const faqs = [
  {
    q: "Do I need an email address to sign up?",
    a: "No. You only choose a username and a password. Because there is no email on file, there is no password recovery, so keep your password somewhere safe.",
  },
  {
    q: "Is TalkWise free?",
    a: "Yes. TalkWise connects members who help each other. There are no paid plans or course fees.",
  },
  {
    q: "Can I both learn and teach?",
    a: "Yes. Every account can learn and help. You choose your learning and teaching topics, with a skill level for each.",
  },
  {
    q: "How does matching work?",
    a: "Matching uses clear rules: the helper must teach your topic, then availability, skill level, shared language, ratings, recent activity and how many requests they already have are scored. If nobody fits right now you can join a queue and get notified.",
  },
  {
    q: "Are calls recorded?",
    a: "No. Voice and video calls are never recorded. Text messages are stored so both participants can read the conversation history.",
  },
  {
    q: "What if someone behaves inappropriately?",
    a: "Block them to stop all contact immediately, and report them. Reports are private and reviewed by administrators.",
  },
];

export default async function LandingPage() {
  const stats = await getPublicStats();
  const popular = stats?.topics.slice(0, 12) ?? [];
  const showCommunityNumbers = Boolean(stats && stats.members > 0);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] opacity-60"
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pt-24 lg:pb-28">
          <div>
            <Badge variant="default" className="mb-5">
              Peer-to-peer learning
            </Badge>
            <h1 className="text-4xl leading-[1.08] font-semibold sm:text-5xl lg:text-[3.4rem]">
              Learn together.
              <br />
              <span className="text-primary">Grow together.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              TalkWise connects you with people who understand what you are trying to learn. Find a helper by topic,
              then work through it together over chat, voice or video.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/register">
                  Start learning <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Log in</Link>
              </Button>
            </div>
            <ul className="mt-8 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {["Username and password only", "Free for every member", "Learn and teach from one account", "Calls are never recorded"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="size-4 text-success" aria-hidden />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          <HeroPreview />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-b">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading eyebrow="How TalkWise works" title="From question to understanding in four steps" />
          <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="relative rounded-lg border bg-surface p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary-soft-foreground">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Topics */}
      <section id="topics" className="scroll-mt-20 border-b bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading
            eyebrow="Popular topics"
            title="Technology, academics, languages and professional skills"
            description={
              stats
                ? `${stats.topicCount} topics are available today. Administrators add more as the community grows.`
                : "Browse topics after you sign up."
            }
          />
          {popular.length > 0 && (
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((topic) => (
                <li key={topic.slug} className="flex items-center justify-between rounded-md border bg-background px-4 py-3">
                  <div>
                    <p className="font-medium">{topic.name}</p>
                    <p className="text-xs text-muted-foreground">{topic.category}</p>
                  </div>
                  {topic.helpers > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {topic.helpers} {topic.helpers === 1 ? "helper" : "helpers"}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {showCommunityNumbers && stats && (
            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-6 border-t pt-8">
              <div>
                <dt className="text-sm text-muted-foreground">Members</dt>
                <dd className="text-2xl font-semibold">{stats.members.toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Completed sessions</dt>
                <dd className="text-2xl font-semibold">{stats.completedSessions.toLocaleString()}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      {/* Benefits */}
      <section className="border-b">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Why peer learning"
              title="People learn best from people"
              description="TalkWise is not a course marketplace or a chatbot. It is a place to find another person who can help, and to help someone in return."
            />
            <div className="mt-8 flex gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" aria-hidden /> Learn from peers
              </div>
              <div className="flex items-center gap-2">
                <HandHeart className="size-4 text-primary" aria-hidden /> Help others
              </div>
            </div>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
            {benefits.map((b) => (
              <div key={b.title} className="bg-surface p-6">
                <h3 className="font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Communication */}
      <section className="border-b bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading eyebrow="Communication" title="Everything a session needs, in one place" />
          <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="flex gap-4">
                <f.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-b">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />
          <div className="mt-10 divide-y rounded-lg border bg-surface">
            {faqs.map((f) => (
              <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold">Ready to learn something with someone?</h2>
            <p className="mt-1 text-muted-foreground">Create an account in under a minute. No email required.</p>
          </div>
          <Button asChild size="lg">
            <Link href="/register">
              Create your account <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : ""}>
      <p className="text-sm font-medium text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold">{title}</h2>
      {description && <p className="mt-3 text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Illustrative product preview. Uses generic roles, not real people or figures. */
function HeroPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none lg:max-w-none">
      <div className="rounded-xl border bg-surface shadow-[0_1px_2px_rgba(15,23,42,.04),0_12px_32px_-12px_rgba(15,23,42,.18)]">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
              H
            </div>
            <div>
              <p className="text-sm font-medium">Your helper</p>
              <p className="text-xs text-muted-foreground">Data Structures · Advanced</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <span className="flex size-8 items-center justify-center rounded-md border text-muted-foreground">
              <Mic className="size-4" />
            </span>
            <span className="flex size-8 items-center justify-center rounded-md border text-muted-foreground">
              <Video className="size-4" />
            </span>
          </div>
        </div>
        <div className="space-y-3 px-4 py-5 text-sm">
          <div className="max-w-[80%] rounded-lg rounded-bl-sm bg-muted px-3 py-2">
            Why is my binary search stuck in an infinite loop?
          </div>
          <div className="ml-auto max-w-[80%] rounded-lg rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">
            Let&apos;s check how you update <span className="font-mono">low</span> when the middle value is too small.
          </div>
          <div className="max-w-[80%] rounded-lg rounded-bl-sm bg-muted px-3 py-2">Ah — I set low = mid instead of mid + 1.</div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" /> Session active · 12:40
          </p>
        </div>
        <div className="border-t px-4 py-3">
          <div className="h-9 rounded-md border bg-background px-3 text-sm leading-9 text-muted-foreground">Write a message…</div>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-4 hidden rounded-lg border bg-surface px-4 py-3 shadow-sm sm:block">
        <p className="text-xs text-muted-foreground">Example session</p>
        <p className="text-sm font-medium">Request accepted · chat + voice</p>
      </div>
    </div>
  );
}
