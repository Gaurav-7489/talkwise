import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  Clock,
  GraduationCap,
  HandHeart,
  Inbox,
  MessagesSquare,
  Search,
  Sparkles,
} from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AvailabilityToggle } from "@/components/dashboard/availability-toggle";
import { StatTile } from "@/components/shared/stat-tile";
import { UserAvatar } from "@/components/shared/user-avatar";
import { RatingBadge } from "@/components/shared/rating";
import { EmptyState } from "@/components/shared/empty-state";
import { LocalTime } from "@/components/shared/local-time";
import { NotificationIcon } from "@/components/notifications/notification-icon";
import { SESSION_STATUS_LABEL, SKILL_LABEL, type SkillLevel } from "@/lib/constants";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

type Progress = {
  completed_sessions: number;
  learned_sessions: number;
  helped_sessions: number;
  learning_seconds: number;
  helping_seconds: number;
  topics_explored: number;
  upcoming_sessions: number;
  pending_received: number;
  pending_sent: number;
};

export default async function DashboardPage() {
  const { profile, supabase } = await requireOnboardedUser();
  const uid = profile.id;

  await supabase.rpc("run_maintenance");

  const [progressRes, topicsRes, requestsRes, upcomingRes, completedRes, conversationsRes, activityRes] = await Promise.all([
    supabase.rpc("my_progress"),
    supabase
      .from("user_topics")
      .select("relationship_type, skill_level, topic:topics!inner(id, name, slug, is_active)")
      .eq("user_id", uid)
      .eq("topic.is_active", true),
    supabase
      .from("match_requests")
      .select(
        "id, status, created_at, requested_time, learner_id, helper_id, topic:topics(name), learner:profiles!match_requests_learner_id_fkey(display_name, avatar_url), helper:profiles!match_requests_helper_id_fkey(display_name, avatar_url)",
      )
      .eq("status", "pending")
      .or(`learner_id.eq.${uid},helper_id.eq.${uid}`)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("sessions")
      .select(
        "id, status, scheduled_at, learner_id, helper_id, communication_method, topic:topics(name), learner:profiles!sessions_learner_id_fkey(display_name, avatar_url), helper:profiles!sessions_helper_id_fkey(display_name, avatar_url)",
      )
      .in("status", ["scheduled", "active"])
      .or(`learner_id.eq.${uid},helper_id.eq.${uid}`)
      .order("scheduled_at", { ascending: true })
      .limit(5),
    supabase
      .from("sessions")
      .select(
        "id, ended_at, started_at, learner_id, topic:topics(name), learner:profiles!sessions_learner_id_fkey(display_name), helper:profiles!sessions_helper_id_fkey(display_name)",
      )
      .eq("status", "completed")
      .or(`learner_id.eq.${uid},helper_id.eq.${uid}`)
      .order("ended_at", { ascending: false })
      .limit(4),
    supabase.rpc("list_conversations"),
    supabase
      .from("notifications")
      .select("id, type, title, content, link, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const progress = (progressRes.data as Progress | null) ?? null;
  const learning = (topicsRes.data ?? []).filter((t) => t.relationship_type === "learn");
  const teaching = (topicsRes.data ?? []).filter((t) => t.relationship_type === "teach");

  // Recommended helpers: best matches across the user's learning topics.
  const recTopics = learning.slice(0, 3);
  const recResults = await Promise.all(
    recTopics.map((t) =>
      supabase.rpc("find_matches", {
        p_topic_id: t.topic.id,
        p_skill_level: t.skill_level,
        p_immediate: false,
        p_limit: 3,
      }),
    ),
  );
  const seen = new Set<string>();
  const recommended: { helper: NonNullable<(typeof recResults)[number]["data"]>[number]; topic: string; slug: string }[] = [];
  recResults.forEach((res, i) => {
    for (const h of res.data ?? []) {
      if (seen.has(h.helper_id)) continue;
      seen.add(h.helper_id);
      recommended.push({ helper: h, topic: recTopics[i]!.topic.name, slug: recTopics[i]!.topic.slug });
    }
  });
  recommended.sort((a, b) => b.helper.score - a.helper.score);

  const conversations = (conversationsRes.data ?? []).filter((c) => c.last_message).slice(0, 4);
  const firstName = profile.display_name.split(" ")[0];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {firstName}</h1>
          <p className="mt-1 text-muted-foreground">Here is what is happening with your learning.</p>
        </div>
        <AvailabilityToggle userId={uid} initial={profile.availability === "available"} />
      </section>

      <section className="flex flex-col gap-3 rounded-lg border bg-surface p-4 sm:flex-row sm:items-center">
        <form action="/discover" className="relative flex-1" role="search">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input name="q" placeholder="Search a topic, e.g. Python or Public Speaking" className="pl-9" aria-label="Search topics and helpers" />
        </form>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/match">
              <Sparkles /> Find a helper
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/discover">
              <GraduationCap /> Start learning
            </Link>
          </Button>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Your statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Completed sessions" value={progress?.completed_sessions ?? 0} icon={CalendarCheck} />
        <StatTile label="Learning time" value={formatDuration(progress?.learning_seconds ?? 0)} icon={Clock} />
        <StatTile label="Sessions helped" value={progress?.helped_sessions ?? 0} icon={HandHeart} />
        <StatTile label="Topics explored" value={progress?.topics_explored ?? 0} icon={BookOpen} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Upcoming sessions */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming sessions</CardTitle>
                <CardDescription>Scheduled and active sessions</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/sessions">
                  All sessions <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {(upcomingRes.data ?? []).length === 0 ? (
                <EmptyState icon={CalendarClock} title="No upcoming sessions" description="Sessions appear here when a helper accepts your request, or you accept one." />
              ) : (
                <ul className="divide-y">
                  {(upcomingRes.data ?? []).map((s) => {
                    const other = s.learner_id === uid ? s.helper : s.learner;
                    const role = s.learner_id === uid ? "Learning" : "Helping";
                    return (
                      <li key={s.id}>
                        <Link href={`/sessions/${s.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                          <UserAvatar name={other?.display_name} src={other?.avatar_url} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{s.topic?.name}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {role} with {other?.display_name ?? "Deleted member"} · <LocalTime iso={s.scheduled_at} />
                            </p>
                          </div>
                          <Badge variant={s.status === "active" ? "success" : "secondary"}>{SESSION_STATUS_LABEL[s.status]}</Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recommended helpers */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recommended helpers</CardTitle>
                <CardDescription>Based on the topics you want to learn</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/discover">
                  Discover <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {learning.length === 0 ? (
                <EmptyState
                  icon={GraduationCap}
                  title="Add topics you want to learn"
                  description="Recommendations are based on your learning topics."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link href="/profile/edit">Edit topics</Link>
                    </Button>
                  }
                />
              ) : recommended.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="No helpers for your topics yet"
                  description="Join the matching queue and we will notify you when someone who teaches your topic becomes available."
                  action={
                    <Button asChild size="sm">
                      <Link href="/match">Open matching</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {recommended.slice(0, 4).map(({ helper, topic }) => (
                    <li key={helper.helper_id} className="flex items-start gap-3 rounded-md border p-3">
                      <UserAvatar name={helper.display_name} src={helper.avatar_url} online={helper.is_online} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/u/${helper.username}`} className="block truncate font-medium hover:underline">
                          {helper.display_name}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {topic} · {SKILL_LABEL[helper.skill_level as SkillLevel]}
                        </p>
                        <RatingBadge avg={helper.rating_avg} count={helper.rating_count} className="mt-1" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent conversations */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent conversations</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/messages">
                  Messages <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {conversations.length === 0 ? (
                <EmptyState icon={MessagesSquare} title="No conversations yet" description="A conversation opens when a learning request is accepted." />
              ) : (
                <ul className="divide-y">
                  {conversations.map((c) => (
                    <li key={c.conversation_id}>
                      <Link href={`/messages/${c.conversation_id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                        <UserAvatar name={c.other_display_name} src={c.other_avatar_url} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{c.other_display_name ?? "Deleted member"}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {c.last_message_sender_id === uid ? "You: " : ""}
                            {c.last_message}
                          </p>
                        </div>
                        {c.unread_count > 0 && <Badge>{c.unread_count} new</Badge>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Pending requests */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Pending requests</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/requests">View</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {(requestsRes.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No pending requests.</p>
              ) : (
                <ul className="space-y-3">
                  {(requestsRes.data ?? []).map((r) => {
                    const incoming = r.helper_id === uid;
                    const other = incoming ? r.learner : r.helper;
                    return (
                      <li key={r.id}>
                        <Link href={`/requests?tab=${incoming ? "received" : "sent"}`} className="flex items-center gap-3 hover:opacity-80">
                          <Inbox className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <div className="min-w-0 text-sm">
                            <p className="truncate font-medium">{r.topic?.name}</p>
                            <p className="truncate text-muted-foreground">
                              {incoming ? "From" : "To"} {other?.display_name}
                            </p>
                          </div>
                          <Badge variant={incoming ? "default" : "secondary"} className="ml-auto">
                            {incoming ? "Received" : "Sent"}
                          </Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Topics */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Your topics</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/profile/edit">Edit</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <TopicList label="Learning" items={learning} />
              <TopicList label="Teaching" items={teaching} />
            </CardContent>
          </Card>

          {/* Completed sessions */}
          <Card>
            <CardHeader>
              <CardTitle>Completed sessions</CardTitle>
            </CardHeader>
            <CardContent>
              {(completedRes.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Completed sessions will appear here.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {(completedRes.data ?? []).map((s) => (
                    <li key={s.id}>
                      <Link href={`/sessions/${s.id}`} className="block hover:opacity-80">
                        <p className="font-medium">{s.topic?.name}</p>
                        <p className="text-muted-foreground">
                          {s.learner_id === uid ? `With ${s.helper?.display_name ?? "a former member"}` : `Helped ${s.learner?.display_name ?? "a former member"}`}
                          {s.ended_at && (
                            <>
                              {" · "}
                              <LocalTime iso={s.ended_at} mode="relative" />
                            </>
                          )}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Button asChild variant="link" className="mt-3 h-auto px-0">
                <Link href="/progress">See your progress</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              {(activityRes.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <ul className="space-y-3">
                  {(activityRes.data ?? []).map((n) => (
                    <li key={n.id} className="flex gap-3">
                      <NotificationIcon type={n.type} className="size-7" />
                      <div className="min-w-0 text-sm">
                        {n.link ? (
                          <Link href={n.link} className="font-medium hover:underline">
                            {n.title}
                          </Link>
                        ) : (
                          <p className="font-medium">{n.title}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          <LocalTime iso={n.created_at} mode="relative" />
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function TopicList({
  label,
  items,
}: {
  label: string;
  items: { skill_level: string; topic: { id: string; name: string; slug: string } }[];
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None yet.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((t) => (
            <Badge key={t.topic.id} variant="secondary" title={SKILL_LABEL[t.skill_level as SkillLevel]}>
              {t.topic.name}
              <span className="text-muted-foreground">· {SKILL_LABEL[t.skill_level as SkillLevel]}</span>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
