import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Inbox, MessageSquare, Mic, Send, Video, Zap } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { LocalTime } from "@/components/shared/local-time";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IncomingRequestActions, CancelRequestButton } from "@/components/requests/request-actions";
import { REQUEST_STATUS_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Learning requests" };

const TABS = [
  { key: "received", label: "Received" },
  { key: "sent", label: "Sent" },
  { key: "history", label: "History" },
] as const;

const METHOD_ICON = { chat: MessageSquare, voice: Mic, video: Video } as const;

export default async function RequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireOnboardedUser();
  const uid = profile.id;
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.tab) ? (sp.tab as (typeof TABS)[number]["key"]) : "received";

  await supabase.rpc("run_maintenance");

  const select =
    "id, status, learning_objective, communication_method, requested_time, created_at, responded_at, expires_at, learner_id, helper_id, topic:topics(name), learner:profiles!match_requests_learner_id_fkey(username, display_name, avatar_url), helper:profiles!match_requests_helper_id_fkey(username, display_name, avatar_url), session:sessions(id)";

  let query = supabase.from("match_requests").select(select).order("created_at", { ascending: false }).limit(50);
  if (tab === "received") query = query.eq("helper_id", uid).eq("status", "pending");
  else if (tab === "sent") query = query.eq("learner_id", uid).eq("status", "pending");
  else query = query.or(`learner_id.eq.${uid},helper_id.eq.${uid}`).neq("status", "pending");

  const [{ data: requests }, { count: receivedCount }, { count: sentCount }] = await Promise.all([
    query,
    supabase.from("match_requests").select("id", { count: "exact", head: true }).eq("helper_id", uid).eq("status", "pending"),
    supabase.from("match_requests").select("id", { count: "exact", head: true }).eq("learner_id", uid).eq("status", "pending"),
  ]);
  const counts: Record<string, number> = { received: receivedCount ?? 0, sent: sentCount ?? 0 };

  return (
    <div>
      <LiveRefresh />
      <PageHeader
        title="Learning requests"
        description="Requests you have received as a helper and sent as a learner."
        actions={
          <Button asChild variant="outline">
            <Link href="/discover">
              <Send /> Find a helper
            </Link>
          </Button>
        }
      />

      <nav aria-label="Request views" className="mb-5 inline-flex rounded-lg bg-muted p-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/requests?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium",
              tab === t.key ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {counts[t.key] ? <span className="rounded-full bg-primary px-1.5 text-[11px] leading-5 text-primary-foreground">{counts[t.key]}</span> : null}
          </Link>
        ))}
      </nav>

      {(requests ?? []).length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === "received" ? "No requests waiting for you" : tab === "sent" ? "No pending requests" : "No past requests"}
          description={
            tab === "received"
              ? "When a learner asks for your help, the request appears here. Make sure your teaching topics are up to date."
              : tab === "sent"
                ? "Find a helper on Discover or use smart matching to send a request."
                : "Accepted, declined, cancelled and expired requests are listed here."
          }
        />
      ) : (
        <ul className="space-y-3">
          {(requests ?? []).map((r) => {
            const incoming = r.helper_id === uid;
            const other = incoming ? r.learner : r.helper;
            const MethodIcon = METHOD_ICON[r.communication_method as keyof typeof METHOD_ICON] ?? MessageSquare;
            const sessionId = Array.isArray(r.session) ? r.session[0]?.id : (r.session as { id: string } | null)?.id;
            return (
              <li key={r.id} className="rounded-lg border bg-surface p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <div className="flex flex-1 gap-3">
                    <UserAvatar name={other?.display_name} src={other?.avatar_url} className="size-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{r.topic?.name}</p>
                        {tab === "history" && (
                          <Badge variant={r.status === "accepted" ? "success" : r.status === "rejected" ? "destructive" : "secondary"}>
                            {REQUEST_STATUS_LABEL[r.status]}
                          </Badge>
                        )}
                        <Badge variant="outline">{incoming ? "As helper" : "As learner"}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {incoming ? "From " : "To "}
                        {other ? (
                          <Link href={`/u/${other.username}`} className="font-medium text-foreground hover:underline">
                            {other.display_name}
                          </Link>
                        ) : (
                          "a former member"
                        )}{" "}
                        · <LocalTime iso={r.created_at} mode="relative" />
                      </p>
                      <p className="mt-2 text-sm whitespace-pre-line">{r.learning_objective}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 capitalize">
                          <MethodIcon className="size-3.5" aria-hidden /> {r.communication_method}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {r.requested_time ? (
                            <>
                              <CalendarClock className="size-3.5" aria-hidden /> <LocalTime iso={r.requested_time} />
                            </>
                          ) : (
                            <>
                              <Zap className="size-3.5" aria-hidden /> As soon as possible
                            </>
                          )}
                        </span>
                        {r.status === "pending" && (
                          <span>
                            Expires <LocalTime iso={r.expires_at} mode="relative" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 md:pt-1">
                    {r.status === "pending" && incoming && <IncomingRequestActions requestId={r.id} />}
                    {r.status === "pending" && !incoming && <CancelRequestButton requestId={r.id} />}
                    {r.status === "accepted" && sessionId && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/sessions/${sessionId}`}>Open session</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
