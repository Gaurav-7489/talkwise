import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Clock, MessageSquare, Mic, Star, Target, Video } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { getLivekitConfig } from "@/lib/env.server";
import { loadConversation } from "@/lib/chat";
import { ChatPanel } from "@/components/chat/chat-panel";
import { CallController } from "@/components/calls/call-controller";
import { SessionControls, SessionTimer } from "@/components/sessions/session-controls";
import { SessionNotes } from "@/components/sessions/session-notes";
import { FeedbackDialog } from "@/components/sessions/feedback-dialog";
import { ReportDialog } from "@/components/safety/report-dialog";
import { UserAvatar } from "@/components/shared/user-avatar";
import { LocalTime } from "@/components/shared/local-time";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { METHOD_LABEL, SESSION_STATUS_LABEL, type CommunicationMethod } from "@/lib/constants";
import { formatDuration } from "@/lib/utils";
import { durationSeconds } from "@/lib/format";

export const metadata: Metadata = { title: "Session" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const METHOD_ICON = { chat: MessageSquare, voice: Mic, video: Video } as const;

const STATUS_VARIANT: Record<string, "default" | "success" | "secondary" | "destructive" | "outline"> = {
  scheduled: "default",
  active: "success",
  completed: "secondary",
  cancelled: "destructive",
  no_show: "outline",
};

export default async function SessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;
  const { profile, supabase } = await requireOnboardedUser();

  await supabase.rpc("run_maintenance");

  const { data: s } = await supabase
    .from("sessions")
    .select(
      "id, status, learning_objective, communication_method, scheduled_at, started_at, ended_at, notes, conversation_id, learner_id, helper_id, topic:topics(name, slug), learner:profiles!sessions_learner_id_fkey(id, username, display_name, avatar_url, account_status), helper:profiles!sessions_helper_id_fkey(id, username, display_name, avatar_url, account_status)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!s) notFound();

  const iAmHelper = s.helper_id === profile.id;
  const other = iAmHelper ? s.learner : s.helper;
  const otherName = other?.display_name ?? "Deleted member";

  const [convo, { data: myFeedback }, { data: theirFeedback }] = await Promise.all([
    s.conversation_id ? loadConversation(supabase, s.conversation_id) : Promise.resolve(null),
    supabase.from("feedback").select("id, rating").eq("session_id", s.id).eq("reviewer_id", profile.id).maybeSingle(),
    supabase.from("feedback").select("rating, helpfulness, communication_quality, comment").eq("session_id", s.id).eq("reviewed_user_id", profile.id).maybeSingle(),
  ]);

  const otherActive = other?.account_status === "active";
  const blocked = convo?.info.blocked ?? false;
  const canInteract = Boolean(other) && otherActive && !blocked;
  const MethodIcon = METHOD_ICON[s.communication_method as CommunicationMethod] ?? MessageSquare;
  const open = s.status === "scheduled" || s.status === "active";
  const callsConfigured = getLivekitConfig() !== null;

  return (
    <div className="space-y-5">
      <LiveRefresh />
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/sessions">
          <ArrowLeft /> All sessions
        </Link>
      </Button>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                  <UserAvatar name={otherName} src={other?.avatar_url} online={convo?.info.other_is_online} className="size-12" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-xl font-semibold">{s.topic?.name ?? "Session"}</h1>
                      <Badge variant={STATUS_VARIANT[s.status] ?? "secondary"}>{SESSION_STATUS_LABEL[s.status]}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {iAmHelper ? "Helping " : "Learning with "}
                      {other ? (
                        <Link href={`/u/${other.username}`} className="font-medium text-foreground hover:underline">
                          {otherName}
                        </Link>
                      ) : (
                        otherName
                      )}
                    </p>
                  </div>
                </div>
                {s.status === "active" && s.started_at && (
                  <div className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-success-soft-foreground">
                    <span className="size-2 animate-pulse rounded-full bg-success" aria-hidden />
                    <SessionTimer startedAt={s.started_at} />
                  </div>
                )}
              </div>

              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-muted-foreground">Scheduled</dt>
                    <dd className="font-medium">
                      <LocalTime iso={s.scheduled_at} mode="session" />
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MethodIcon className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-muted-foreground">Preferred method</dt>
                    <dd className="font-medium">{METHOD_LABEL[s.communication_method as CommunicationMethod]}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-muted-foreground">Duration</dt>
                    <dd className="font-medium">
                      {s.status === "completed" ? formatDuration(durationSeconds(s.started_at, s.ended_at)) : s.status === "active" ? "In progress" : "Not started"}
                    </dd>
                  </div>
                </div>
              </dl>

              {s.learning_objective && (
                <div className="rounded-lg bg-muted/60 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1.5 font-medium">
                    <Target className="size-4" aria-hidden /> Learning objective
                  </p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{s.learning_objective}</p>
                </div>
              )}

              {open && !canInteract && (
                <p role="status" className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning-soft-foreground">
                  {blocked ? "This session can't continue because one of you has blocked the other." : "Your partner's account is not active, so this session can't continue."}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <SessionControls sessionId={s.id} status={s.status} scheduledAt={s.scheduled_at} canStart={canInteract} />
                {s.status === "completed" &&
                  (myFeedback ? (
                    <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden /> You rated this session {myFeedback.rating}/5
                    </p>
                  ) : other ? (
                    <FeedbackDialog sessionId={s.id} otherName={otherName} defaultOpen={sp.feedback === "1"} />
                  ) : null)}
                {other && (
                  <ReportDialog userId={other.id} name={otherName} sessionId={s.id} conversationId={s.conversation_id ?? undefined} variant="ghost" />
                )}
              </div>
            </CardContent>
          </Card>

          {open && other && (
            <section aria-labelledby="call-heading" className="space-y-3">
              <h2 id="call-heading" className="text-base font-semibold">
                Voice &amp; video
              </h2>
              <CallController
                sessionId={s.id}
                userId={profile.id}
                me={{ display_name: profile.display_name, avatar_url: profile.avatar_url }}
                other={{ display_name: otherName, avatar_url: other.avatar_url }}
                canCall={canInteract}
                callsConfigured={callsConfigured}
                sessionActiveOrScheduled={open}
              />
            </section>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <SessionNotes sessionId={s.id} initialNotes={s.notes} readOnly={s.status === "cancelled" || s.status === "no_show"} />
            </CardContent>
          </Card>

          {theirFeedback && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Feedback you received</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  Overall {theirFeedback.rating}/5 · Helpfulness {theirFeedback.helpfulness}/5 · Communication {theirFeedback.communication_quality}/5
                </p>
                {theirFeedback.comment && <p className="text-muted-foreground">“{theirFeedback.comment}”</p>}
              </CardContent>
            </Card>
          )}
        </div>

        {convo && s.conversation_id && (
          <div className="flex h-[600px] flex-col overflow-hidden rounded-lg border bg-surface lg:sticky lg:top-20 lg:h-[calc(100dvh-7rem)]">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="font-semibold">Chat</h2>
              <Button asChild size="sm" variant="ghost">
                <Link href={`/messages/${s.conversation_id}`}>Open full chat</Link>
              </Button>
            </div>
            <ChatPanel
              className="flex-1"
              conversationId={s.conversation_id}
              me={{ id: profile.id, display_name: profile.display_name, avatar_url: profile.avatar_url }}
              other={{ id: convo.info.other_user_id, display_name: otherName, avatar_url: convo.info.other_avatar_url }}
              initialMessages={convo.messages}
              initialHasMore={convo.hasMore}
              initialOtherLastReadAt={convo.info.other_last_read_at}
              canMessage={convo.info.can_message}
              disabledReason={convo.disabledReason}
            />
          </div>
        )}
      </div>
    </div>
  );
}
