"use client";

import Link from "next/link";
import { useState } from "react";
import { format, isToday, isTomorrow } from "date-fns";
import { CalendarClock, CalendarPlus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SessionRow } from "@/components/demo/session-row";
import { FeedbackDialog } from "@/components/demo/dialogs";
import { useDemo } from "@/lib/demo/store";
import { findPerson, pastSessions, upcomingSessions } from "@/lib/demo/selectors";
import type { LearningSession } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

type Role = "all" | "learning" | "helping";

function dayLabel(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEEE, d MMMM");
}

function groupByDay(list: LearningSession[], key: (s: LearningSession) => string) {
  const groups: { label: string; items: LearningSession[] }[] = [];
  for (const s of list) {
    const label = dayLabel(key(s));
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(s);
    else groups.push({ label, items: [s] });
  }
  return groups;
}

export function SessionsView() {
  const state = useDemo();
  const [role, setRole] = useState<Role>("all");
  const [feedbackFor, setFeedbackFor] = useState<LearningSession | null>(null);
  const filter = (s: LearningSession) => role === "all" || s.role === role;
  const upcoming = upcomingSessions(state).filter(filter);
  const past = pastSessions(state).filter(filter);
  const pendingFeedback = pastSessions(state).filter((s) => s.status === "completed" && !s.feedbackGiven).length;

  return (
    <div>
      <PageHeader
        title="Sessions"
        description="Everything you've booked, learned and taught."
        actions={
          <Button asChild>
            <Link href="/match">
              <CalendarPlus /> Book a session
            </Link>
          </Button>
        }
      />

      <Tabs defaultValue="upcoming">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming ({upcomingSessions(state).length})</TabsTrigger>
            <TabsTrigger value="past">
              Past
              {pendingFeedback > 0 && <span className="rounded-full bg-warning-soft px-1.5 text-[11px] text-warning-soft-foreground">{pendingFeedback} to rate</span>}
            </TabsTrigger>
          </TabsList>
          <div className="flex gap-1 rounded-lg border bg-surface p-0.5" role="radiogroup" aria-label="Filter by role">
            {(["all", "learning", "helping"] as const).map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn("rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors", role === r ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <TabsContent value="upcoming">
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nothing scheduled"
              description="Find a partner and send a request to book a session."
              action={
                <Button asChild>
                  <Link href="/match">Find a partner</Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-5">
              {groupByDay(upcoming, (s) => s.scheduledAt).map((g) => (
                <section key={g.label}>
                  <h2 className="mb-1.5 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h2>
                  <div className="divide-y rounded-xl border bg-surface px-2 shadow-card">
                    {g.items.map((s) => (
                      <SessionRow key={s.id} session={s} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past">
          {past.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No past sessions" description="Completed and cancelled sessions show up here." />
          ) : (
            <div className="divide-y rounded-xl border bg-surface px-2 shadow-card">
              {past.map((s) => (
                <div key={s.id} className="flex items-center">
                  <SessionRow session={s} className="flex-1" />
                  {s.status === "completed" && !s.feedbackGiven ? (
                    <Button size="sm" variant="soft" className="mr-2 shrink-0" onClick={() => setFeedbackFor(s)}>
                      <Star /> Rate
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {feedbackFor && (
        <FeedbackDialog
          sessionId={feedbackFor.id}
          partnerName={findPerson(state, feedbackFor.partnerId)?.name ?? "your partner"}
          open={!!feedbackFor}
          onOpenChange={(o) => !o && setFeedbackFor(null)}
        />
      )}
    </div>
  );
}
