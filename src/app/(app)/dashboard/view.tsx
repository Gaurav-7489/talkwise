"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  Compass,
  HandHeart,
  MessageSquareText,
  Sparkles,
  Star,
  Video,
  Phone,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { FadeIn, Kpi, MethodLabel, SectionTitle } from "@/components/demo/bits";
import { PersonCard } from "@/components/demo/person-card";
import { MiniBars } from "@/components/demo/charts";
import { SessionRow, startsIn } from "@/components/demo/session-row";
import { NotificationGlyph } from "@/components/demo/notification-glyph";
import { EmptyState } from "@/components/shared/empty-state";
import { acceptRequest, declineRequest, openConversation, startCall, updateMe, useDemo } from "@/lib/demo/store";
import { findMatches } from "@/lib/demo/matching";
import { findPerson, findTopic, lastMessage, minutesLabel, progressStats, sortedConversations, upcomingSessions } from "@/lib/demo/selectors";
import type { Availability } from "@/lib/demo/types";
import { relativeTime, sessionTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function DashboardView() {
  const state = useDemo();
  const router = useRouter();
  const stats = progressStats(state);
  const upcoming = upcomingSessions(state);
  const next = upcoming[0];
  const nextPartner = next ? findPerson(state, next.partnerId) : undefined;
  const nextTopic = next ? findTopic(state, next.topicId) : undefined;
  const incoming = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending");
  const first = state.me.name.split(" ")[0];
  const online = state.people.filter((p) => p.online && p.status === "active" && !state.blocked.includes(p.id));
  const thisWeek = state.history[state.history.length - 1];
  const lastWeek = state.history[state.history.length - 2];
  const weekMins = thisWeek ? thisWeek.learningMins + thisWeek.helpingMins : 0;
  const lastWeekMins = lastWeek ? lastWeek.learningMins + lastWeek.helpingMins : 0;

  // Recommendations: best match for each topic you are learning.
  const seen = new Set<string>();
  const recommended = state.me.learns
    .flatMap((l) => findMatches(state.people, state.me, { topicId: l.topicId, level: l.level }, state.blocked).slice(0, 2).map((m) => ({ ...m, topicId: l.topicId })))
    .sort((a, b) => b.score - a.score)
    .filter((m) => (seen.has(m.person.id) ? false : (seen.add(m.person.id), true)))
    .slice(0, 3);

  const conversations = sortedConversations(state).slice(0, 4);
  const recentWeeks = state.history.slice(-8);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <FadeIn>
        <section className="relative overflow-hidden rounded-2xl border bg-surface shadow-card">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(60rem 18rem at 0% 0%, color-mix(in srgb, var(--primary) 10%, transparent), transparent 60%), radial-gradient(40rem 16rem at 100% 100%, color-mix(in srgb, var(--series-2) 10%, transparent), transparent 60%)",
            }}
          />
          <div className="relative grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_minmax(0,22rem)] lg:items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{format(new Date(), "EEEE, d MMMM")}</p>
              <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
                {greeting()}, {first} 👋
              </h1>
              <p className="mt-2 max-w-xl text-muted-foreground">
                You have <strong className="font-semibold text-foreground">{upcoming.length} upcoming session{upcoming.length === 1 ? "" : "s"}</strong>
                {incoming.length > 0 && (
                  <>
                    {" "}and <strong className="font-semibold text-foreground">{incoming.length} new request{incoming.length === 1 ? "" : "s"}</strong>
                  </>
                )}
                . Keep the streak going!
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button asChild>
                  <Link href="/match">
                    <Sparkles /> Find a learning partner
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/discover">
                    <Compass /> Browse people
                  </Link>
                </Button>
                <AvailabilitySwitch value={state.me.availability} />
              </div>
            </div>

            {next && nextPartner ? (
              <div className="rounded-xl border bg-surface/90 p-4 shadow-card backdrop-blur">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-primary uppercase">{next.status === "active" ? "Happening now" : "Next session"}</p>
                  <Badge variant={next.status === "active" ? "success" : "secondary"}>{next.status === "active" ? "Live" : startsIn(next.scheduledAt)}</Badge>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <PersonAvatar name={nextPartner.name} hue={nextPartner.hue} status={presenceOf(nextPartner)} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{nextTopic?.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {next.role === "learning" ? "with" : "helping"} {nextPartner.name}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden />
                    {sessionTime(next.scheduledAt)}
                  </span>
                  <MethodLabel method={next.method} />
                </div>
                <div className="mt-4 flex gap-2">
                  {next.method !== "chat" && (
                    <Button size="sm" className="flex-1" onClick={() => startCall(next.partnerId, next.method === "video" ? "video" : "voice", next.id)}>
                      {next.method === "video" ? <Video /> : <Phone />} Join call
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link href={`/sessions/${next.id}`}>Details</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">No sessions booked yet.</div>
            )}
          </div>
        </section>
      </FadeIn>

      {/* KPIs */}
      <FadeIn delay={0.05}>
        <section aria-label="Your statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Sessions completed" value={stats.completed} hint={`${stats.streak}-week streak 🔥`} icon={CalendarCheck} />
          <Kpi label="Time learning" value={minutesLabel(stats.learningMins)} hint="Last 12 weeks" icon={Clock} tone="violet" />
          <Kpi label="Time helping" value={minutesLabel(stats.helpingMins)} hint={`${stats.helpedPeople} people helped`} icon={HandHeart} tone="success" />
          <Kpi label="Your rating" value={stats.avgRating ? stats.avgRating.toFixed(1) : "—"} hint={`From ${stats.ratingCount} reviews`} icon={Star} tone="warning" />
        </section>
      </FadeIn>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FadeIn delay={0.1}>
            <Card>
              <SectionTitle
                title="Upcoming sessions"
                description="Your scheduled learning and helping"
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/sessions">
                      View all <ArrowRight />
                    </Link>
                  </Button>
                }
              />
              <div className="px-3 pb-3">
                {upcoming.length === 0 ? (
                  <EmptyState icon={CalendarClock} title="No upcoming sessions" description="Send a request to someone on Discover to book your first session." className="m-2" />
                ) : (
                  <div className="divide-y">
                    {upcoming.slice(0, 4).map((s) => (
                      <SessionRow key={s.id} session={s} />
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </FadeIn>

          <FadeIn delay={0.15}>
            <section>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold">Recommended for you</h2>
                  <p className="text-sm text-muted-foreground">Best matches for the topics you&apos;re learning</p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/match">
                    Smart match <ArrowRight />
                  </Link>
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((m) => (
                  <PersonCard key={m.person.id} person={m.person} highlightTopicId={m.topicId} score={m.score} />
                ))}
              </div>
            </section>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Card>
              <SectionTitle
                title="Recent conversations"
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/messages">
                      Messages <ArrowRight />
                    </Link>
                  </Button>
                }
              />
              <ul className="px-3 pb-3">
                {conversations.map((c) => {
                  const p = findPerson(state, c.partnerId);
                  const last = lastMessage(c);
                  if (!p) return null;
                  return (
                    <li key={c.id}>
                      <Link href={`/messages/${c.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent/60">
                        <PersonAvatar name={p.name} hue={p.hue} size="md" status={presenceOf(p)} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{p.name}</p>
                            <span className="shrink-0 text-xs text-muted-foreground">{last ? relativeTime(last.at) : ""}</span>
                          </div>
                          <p className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-muted-foreground")}>
                            {last?.from === "me" ? "You: " : ""}
                            {last?.body ?? "Say hello 👋"}
                          </p>
                        </div>
                        {c.unread > 0 && <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{c.unread}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </FadeIn>
        </div>

        <div className="space-y-6">
          <FadeIn delay={0.1}>
            <Card>
              <SectionTitle title="Active now" description={`${online.length} members online`} />
              <ul className="space-y-1 px-3 pb-3">
                {online.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-accent/60">
                    <Link href={`/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <PersonAvatar name={p.name} hue={p.hue} size="sm" status={presenceOf(p)} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{p.teaches.map((t) => findTopic(state, t.topicId)?.name).slice(0, 2).join(", ")}</p>
                      </div>
                    </Link>
                    <Button size="icon-sm" variant="ghost" aria-label={`Message ${p.name}`} onClick={() => router.push(`/messages/${openConversation(p.id)}`)}>
                      <MessageSquareText />
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          </FadeIn>

          <FadeIn delay={0.15}>
            <Card>
              <SectionTitle
                title="New requests"
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/requests">All</Link>
                  </Button>
                }
              />
              <div className="space-y-3 px-5 pb-5">
                {incoming.length === 0 && <p className="text-sm text-muted-foreground">No new requests. You&apos;re all caught up.</p>}
                {incoming.slice(0, 3).map((r) => {
                  const p = findPerson(state, r.partnerId);
                  const t = findTopic(state, r.topicId);
                  if (!p) return null;
                  return (
                    <div key={r.id} className="rounded-lg border p-3">
                      <div className="flex items-center gap-2.5">
                        <PersonAvatar name={p.name} hue={p.hue} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{p.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {t?.name} · {sessionTime(r.proposedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            const sid = acceptRequest(r.id);
                            toast.success(`Session booked with ${p.name.split(" ")[0]}`, { action: sid ? { label: "Open", onClick: () => router.push(`/sessions/${sid}`) } : undefined });
                          }}
                        >
                          <Check /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => {
                            declineRequest(r.id);
                            toast("Request declined");
                          }}
                        >
                          <X /> Decline
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Card>
              <SectionTitle
                title="This week"
                description={`${minutesLabel(weekMins)} so far · ${lastWeekMins ? `${minutesLabel(lastWeekMins)} last week` : "nothing last week"}`}
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/progress">Progress</Link>
                  </Button>
                }
              />
              <div className="px-5 pt-4 pb-5">
                <MiniBars values={recentWeeks.map((w) => w.learningMins + w.helpingMins)} labels={recentWeeks.map((w) => format(new Date(w.weekStart), "d MMM"))} />
                <p className="mt-2 text-xs text-muted-foreground">Minutes per week, last 8 weeks</p>
              </div>
            </Card>
          </FadeIn>

          <FadeIn delay={0.25}>
            <Card>
              <SectionTitle
                title="Recent activity"
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/notifications">All</Link>
                  </Button>
                }
              />
              <ul className="space-y-3 px-5 pb-5">
                {state.notifications.slice(0, 5).map((n) => (
                  <li key={n.id}>
                    <Link href={n.link ?? "/notifications"} className="flex gap-3 hover:opacity-80">
                      <NotificationGlyph type={n.type} className="size-7" />
                      <div className="min-w-0 text-sm">
                        <p className="truncate font-medium">{n.title}</p>
                        <p className="text-xs text-muted-foreground">{relativeTime(n.at)}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}

const AVAILABILITY: { value: Availability; label: string; dot: string }[] = [
  { value: "available", label: "Available", dot: "bg-success" },
  { value: "busy", label: "Busy", dot: "bg-warning" },
  { value: "away", label: "Away", dot: "bg-muted-foreground/60" },
];

function AvailabilitySwitch({ value }: { value: Availability }) {
  return (
    <div role="radiogroup" aria-label="Your availability" className="inline-flex rounded-lg border bg-surface p-0.5 shadow-card">
      {AVAILABILITY.map((a) => (
        <button
          key={a.value}
          role="radio"
          aria-checked={value === a.value}
          onClick={() => {
            updateMe({ availability: a.value });
            toast(`You're now ${a.label.toLowerCase()}`, { description: a.value === "available" ? "Learners can find you in Smart match." : undefined });
          }}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
            value === a.value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className={cn("size-2 rounded-full", a.dot)} aria-hidden />
          {a.label}
        </button>
      ))}
    </div>
  );
}
