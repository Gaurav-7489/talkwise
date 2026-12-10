import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ChevronRight } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { LocalTime } from "@/components/shared/local-time";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { METHOD_LABEL, SESSION_STATUS_LABEL, type CommunicationMethod } from "@/lib/constants";
import { durationSeconds } from "@/lib/format";
import { cn, formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Sessions" };

const TABS = [
  { key: "upcoming", label: "Upcoming & active" },
  { key: "past", label: "Past" },
] as const;

export default async function SessionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireOnboardedUser();
  const uid = profile.id;
  const sp = await searchParams;
  const tab = sp.tab === "past" ? "past" : "upcoming";

  await supabase.rpc("run_maintenance");

  let query = supabase
    .from("sessions")
    .select(
      "id, status, scheduled_at, started_at, ended_at, communication_method, helper_id, topic:topics(name), learner:profiles!sessions_learner_id_fkey(display_name, avatar_url), helper:profiles!sessions_helper_id_fkey(display_name, avatar_url)",
    )
    .or(`learner_id.eq.${uid},helper_id.eq.${uid}`)
    .limit(100);
  query =
    tab === "upcoming"
      ? query.in("status", ["scheduled", "active"]).order("scheduled_at", { ascending: true })
      : query.in("status", ["completed", "cancelled", "no_show"]).order("scheduled_at", { ascending: false });

  const { data: sessions } = await query;
  const ids = (sessions ?? []).filter((s) => s.status === "completed").map((s) => s.id);
  const { data: given } = ids.length
    ? await supabase.from("feedback").select("session_id").eq("reviewer_id", uid).in("session_id", ids)
    : { data: [] as { session_id: string }[] };
  const reviewed = new Set((given ?? []).map((g) => g.session_id));

  return (
    <div>
      <LiveRefresh />
      <PageHeader
        title="Sessions"
        description="Your learning and helping sessions. Times are shown in your timezone."
        actions={
          <Button asChild variant="outline">
            <Link href="/match">Find a helper</Link>
          </Button>
        }
      />
      <nav aria-label="Session views" className="mb-5 inline-flex rounded-lg bg-muted p-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/sessions?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-md px-3 text-sm font-medium",
              tab === t.key ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {(sessions ?? []).length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={tab === "upcoming" ? "No upcoming sessions" : "No past sessions yet"}
          description={
            tab === "upcoming"
              ? "Sessions appear here when a learning request is accepted."
              : "Completed, cancelled and missed sessions are listed here."
          }
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-surface">
          {(sessions ?? []).map((s) => {
            const iAmHelper = s.helper_id === uid;
            const other = iAmHelper ? s.learner : s.helper;
            const needsFeedback = s.status === "completed" && !reviewed.has(s.id) && other;
            return (
              <li key={s.id}>
                <Link href={`/sessions/${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60">
                  <UserAvatar name={other?.display_name ?? "Deleted member"} src={other?.avatar_url} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{s.topic?.name}</p>
                      <Badge variant={s.status === "active" ? "success" : s.status === "scheduled" ? "default" : s.status === "completed" ? "secondary" : "outline"}>
                        {SESSION_STATUS_LABEL[s.status]}
                      </Badge>
                      {needsFeedback && <Badge variant="warning">Feedback pending</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {iAmHelper ? "Helping" : "Learning with"} {other?.display_name ?? "a deleted member"} · {METHOD_LABEL[s.communication_method as CommunicationMethod]}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <LocalTime iso={s.scheduled_at} mode="session" className="block" />
                    {s.status === "completed" && (
                      <span className="text-xs text-muted-foreground">{formatDuration(durationSeconds(s.started_at, s.ended_at))}</span>
                    )}
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
