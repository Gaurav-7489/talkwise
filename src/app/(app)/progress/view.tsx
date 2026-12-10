"use client";

import { Award, CalendarCheck, Clock, Flame, HandHeart, Languages, Lock, Medal, Star, Trophy, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { FadeIn, Kpi, SectionTitle, Stars } from "@/components/demo/bits";
import { ActivityHeatmap, TopicBars, WeeklyActivityChart } from "@/components/demo/charts";
import { PersonAvatar } from "@/components/demo/avatar";
import { useDemo } from "@/lib/demo/store";
import { findPerson, findTopic, minutesLabel, progressStats } from "@/lib/demo/selectors";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Earlier sessions that are summarised in the weekly history but not listed individually. */
const EARLIER_MINUTES: Record<string, number> = {
  "t-python": 360,
  "t-spanish": 240,
  "t-machine-learning": 150,
  "t-public-speaking": 120,
  "t-ui-design": 180,
  "t-figma": 60,
  "t-english-writing": 90,
};

export function ProgressView() {
  const state = useDemo();
  const stats = progressStats(state);
  const done = state.sessions.filter((s) => s.status === "completed");

  const byTopic = new Map<string, number>(Object.entries(EARLIER_MINUTES));
  for (const s of done) {
    const mins = s.startedAt && s.endedAt ? Math.round((new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60000) : s.durationMins;
    byTopic.set(s.topicId, (byTopic.get(s.topicId) ?? 0) + mins);
  }
  const topicRows = [...byTopic.entries()]
    .map(([id, minutes]) => ({ name: findTopic(state, id)?.name ?? "Other", minutes }))
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 6);

  const goalMins = 180;
  const week = state.history[state.history.length - 1];
  const weekMins = week ? week.learningMins + week.helpingMins : 0;
  const goalPct = Math.min(100, Math.round((weekMins / goalMins) * 100));

  const reviews = state.sessions
    .filter((s) => s.feedbackReceived)
    .sort((a, b) => b.feedbackReceived!.at.localeCompare(a.feedbackReceived!.at))
    .slice(0, 4);

  const badges = [
    { icon: CalendarCheck, title: "First session", desc: "Complete a session", earned: stats.completed >= 1 },
    { icon: Flame, title: "On a roll", desc: "4-week streak", earned: stats.streak >= 4 },
    { icon: HandHeart, title: "Helping hand", desc: "Help 3 people", earned: stats.helpedPeople >= 3 },
    { icon: Star, title: "Five stars", desc: "Average 4.8 or more", earned: stats.avgRating >= 4.8 },
    { icon: Languages, title: "Polyglot", desc: "Learn 2 languages", earned: state.me.learns.filter((l) => findTopic(state, l.topicId)?.category === "Languages").length >= 2 },
    { icon: Trophy, title: "Marathon", desc: "50 hours of learning", earned: stats.learningMins >= 3000 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Progress" description="Your learning over the last 12 weeks." />

      <FadeIn>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
          <Kpi label="Sessions" value={stats.completed} hint="Completed" icon={CalendarCheck} />
          <Kpi label="Learning" value={minutesLabel(stats.learningMins)} hint={`${stats.topicsExplored} topics explored`} icon={Clock} tone="violet" />
          <Kpi label="Helping" value={minutesLabel(stats.helpingMins)} hint={`${stats.helpedPeople} people helped`} icon={Users} tone="success" />
          <Kpi label="Streak" value={`${stats.streak} weeks`} hint="With at least one session" icon={Flame} tone="warning" />
        </section>
      </FadeIn>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <FadeIn delay={0.05} className="lg:col-span-2">
          <Card className="h-full">
            <SectionTitle title="Weekly activity" description="Minutes spent learning and helping each week" />
            <div className="px-5 pb-5">
              <WeeklyActivityChart data={state.history} />
            </div>
          </Card>
        </FadeIn>

        <FadeIn delay={0.1}>
          <Card className="h-full">
            <SectionTitle title="Weekly goal" description={`${minutesLabel(goalMins)} of learning and helping`} />
            <div className="flex flex-col items-center px-5 pb-6">
              <GoalRing pct={goalPct} />
              <p className="mt-3 text-sm">
                <span className="font-semibold tabular-nums">{minutesLabel(weekMins)}</span> <span className="text-muted-foreground">this week</span>
              </p>
              <p className="mt-1 text-center text-xs text-muted-foreground">
                {goalPct >= 100 ? "Goal reached. Brilliant work! 🎉" : `${minutesLabel(goalMins - weekMins)} to go. One more session gets you there.`}
              </p>
            </div>
          </Card>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FadeIn delay={0.1}>
          <Card className="h-full">
            <SectionTitle title="Daily activity" description="Each square is one day" />
            <div className="px-5 pb-5">
              <ActivityHeatmap weeks={state.history} />
            </div>
          </Card>
        </FadeIn>
        <FadeIn delay={0.15}>
          <Card className="h-full">
            <SectionTitle title="Time by topic" description="Learning and helping combined" />
            <div className="px-5 pb-5">
              <TopicBars rows={topicRows} />
            </div>
          </Card>
        </FadeIn>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FadeIn delay={0.15}>
          <Card className="h-full">
            <SectionTitle title="Achievements" description={`${badges.filter((b) => b.earned).length} of ${badges.length} earned`} />
            <ul className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3">
              {badges.map((b) => (
                <li
                  key={b.title}
                  className={cn("flex flex-col items-center rounded-xl border p-3 text-center transition-transform hover:-translate-y-0.5", b.earned ? "bg-surface" : "bg-muted/40 opacity-70")}
                >
                  <span className={cn("relative flex size-11 items-center justify-center rounded-full", b.earned ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground")}>
                    <b.icon className="size-5" aria-hidden />
                    {!b.earned && <Lock className="absolute -right-0.5 -bottom-0.5 size-4 rounded-full bg-surface p-0.5" aria-hidden />}
                  </span>
                  <p className="mt-2 text-sm font-medium">{b.title}</p>
                  <p className="text-[11px] text-muted-foreground">{b.earned ? "Earned" : b.desc}</p>
                </li>
              ))}
            </ul>
          </Card>
        </FadeIn>

        <FadeIn delay={0.2}>
          <Card className="h-full">
            <SectionTitle
              title="What partners say"
              description={stats.ratingCount ? `${stats.avgRating.toFixed(1)} average from ${stats.ratingCount} reviews` : "No reviews yet"}
              action={<Medal className="size-5 text-warning" aria-hidden />}
            />
            <ul className="space-y-4 px-5 pb-5">
              {reviews.map((s) => {
                const p = findPerson(state, s.partnerId);
                const f = s.feedbackReceived!;
                return (
                  <li key={s.id} className="flex gap-3">
                    <PersonAvatar name={p?.name ?? "Member"} hue={p?.hue ?? 0} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{p?.name}</p>
                        <Stars value={f.rating} />
                      </div>
                      {f.comment && <p className="mt-0.5 text-sm text-muted-foreground">“{f.comment}”</p>}
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {findTopic(state, s.topicId)?.name} · {relativeTime(f.at)}
                      </p>
                    </div>
                  </li>
                );
              })}
              {reviews.length === 0 && <p className="text-sm text-muted-foreground">Complete a session to receive your first review.</p>}
            </ul>
          </Card>
        </FadeIn>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Award className="size-3.5" aria-hidden /> Sample history for the demo. Completing a session updates these numbers.
      </p>
    </div>
  );
}

function GoalRing({ pct }: { pct: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36" role="img" aria-label={`${pct}% of weekly goal`}>
      <svg viewBox="0 0 128 128" className="size-36 -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--muted)" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums">{pct}%</span>
        <span className="text-xs text-muted-foreground">of goal</span>
      </span>
    </div>
  );
}
