"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PersonAvatar } from "@/components/demo/avatar";
import { MethodLabel } from "@/components/demo/bits";
import { useDemo } from "@/lib/demo/store";
import { findPerson, findTopic } from "@/lib/demo/selectors";
import type { LearningSession, SessionStatus } from "@/lib/demo/types";
import { SESSION_STATUS_LABEL } from "@/lib/constants";
import { sessionTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const STATUS_VARIANT: Record<SessionStatus, "default" | "secondary" | "success" | "warning" | "destructive"> = {
  scheduled: "default",
  active: "success",
  completed: "secondary",
  cancelled: "destructive",
  no_show: "warning",
};

export function SessionRow({ session, className }: { session: LearningSession; className?: string }) {
  const state = useDemo();
  const partner = findPerson(state, session.partnerId);
  const topic = findTopic(state, session.topicId);
  const when = new Date(session.scheduledAt);
  return (
    <Link
      href={`/sessions/${session.id}`}
      className={cn("group flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-accent/60 sm:gap-4", className)}
    >
      <div className="hidden w-12 shrink-0 flex-col items-center rounded-lg border bg-surface py-1 text-center sm:flex">
        <span className="text-[10px] font-semibold text-primary uppercase">{when.toLocaleDateString(undefined, { month: "short" })}</span>
        <span className="text-lg leading-tight font-semibold tabular-nums">{when.getDate()}</span>
      </div>
      <PersonAvatar name={partner?.name ?? "Member"} hue={partner?.hue ?? 0} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{topic?.name ?? "Session"}</p>
        <p className="truncate text-xs text-muted-foreground">
          {session.role === "learning" ? "Learning with" : "Helping"} {partner?.name ?? "a member"} · {sessionTime(session.scheduledAt)}
        </p>
      </div>
      <MethodLabel method={session.method} className="hidden text-xs text-muted-foreground md:inline-flex" />
      <Badge variant={STATUS_VARIANT[session.status]} className={session.status === "active" ? "animate-pulse" : undefined}>
        {session.status === "active" ? "Live now" : SESSION_STATUS_LABEL[session.status]}
      </Badge>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** "in 2 hours" style label that only renders on the client. */
export function startsIn(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(diff / 60000);
  if (mins <= 0) return "now";
  if (mins < 60) return `in ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `in ${h} hour${h === 1 ? "" : "s"}`;
  const d = Math.round(h / 24);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}
