import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, Flag, Inbox, LibraryBig, MessagesSquare, PlayCircle, UserX, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { StatTile } from "@/components/shared/stat-tile";
import { LocalTime } from "@/components/shared/local-time";
import { DailyChart } from "@/components/admin/daily-chart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Administration" };

type Stats = {
  total_users: number;
  active_users: number;
  suspended_users: number;
  completed_sessions: number;
  active_sessions: number;
  scheduled_sessions: number;
  pending_reports: number;
  total_topics: number;
  total_requests: number;
  total_messages: number;
  daily: { day: string; sessions: number; registrations: number }[];
  recent_registrations: { id: string; username: string; display_name: string; created_at: string; account_status: string }[];
  top_topics: { name: string; sessions: number }[];
};

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_stats");
  const s = data as Stats | null;
  if (error || !s) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Platform statistics could not be loaded.
      </p>
    );
  }
  const maxTopic = Math.max(1, ...s.top_topics.map((t) => Number(t.sessions)));

  return (
    <div className="space-y-6">
      <PageHeader title="Platform overview" description="Live figures from the database." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Members" value={s.total_users} hint={`${s.suspended_users} suspended`} icon={Users} />
        <StatTile label="Completed sessions" value={s.completed_sessions} icon={CalendarCheck} />
        <StatTile label="Active now" value={s.active_sessions} hint={`${s.scheduled_sessions} scheduled`} icon={PlayCircle} />
        <StatTile label="Open reports" value={s.pending_reports} icon={Flag} />
        <StatTile label="Active topics" value={s.total_topics} icon={LibraryBig} />
        <StatTile label="Requests sent" value={s.total_requests} icon={Inbox} />
        <StatTile label="Messages sent" value={s.total_messages} icon={MessagesSquare} />
        <StatTile label="Suspended" value={s.suspended_users} icon={UserX} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Completed sessions per day</CardTitle>
            <CardDescription>Last 14 days (UTC)</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyChart data={s.daily} dataKey="sessions" label="Completed sessions" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registrations per day</CardTitle>
            <CardDescription>Last 14 days (UTC)</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyChart data={s.daily} dataKey="registrations" label="Registrations" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most-learned topics</CardTitle>
            <CardDescription>By completed sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {s.top_topics.length === 0 ? (
              <p className="text-sm text-muted-foreground">No completed sessions yet.</p>
            ) : (
              <ul className="space-y-3">
                {s.top_topics.map((t) => (
                  <li key={t.name} className="text-sm">
                    <div className="mb-1 flex justify-between">
                      <span className="font-medium">{t.name}</span>
                      <span className="tabular-nums text-muted-foreground">{t.sessions}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted" aria-hidden>
                      <div className="h-2 rounded-full bg-primary" style={{ width: `${(Number(t.sessions) / maxTopic) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Newest members</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {s.recent_registrations.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{u.display_name}</span> <span className="text-muted-foreground">@{u.username}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {u.account_status !== "active" && <Badge variant="destructive">Suspended</Badge>}
                    <LocalTime iso={u.created_at} mode="relative" className="text-xs text-muted-foreground" />
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/admin/users" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
              Manage users
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
