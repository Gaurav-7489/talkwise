import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { MarkAllReadButton, NotificationList } from "@/components/notifications/notification-list";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireOnboardedUser();
  const sp = await searchParams;
  const filter = sp.filter === "unread" ? "unread" : "all";

  let query = supabase
    .from("notifications")
    .select("id, type, title, content, link, is_read, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (filter === "unread") query = query.eq("is_read", false);
  const [{ data: items }, { count: unread }] = await Promise.all([
    query,
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", profile.id).eq("is_read", false),
  ]);

  return (
    <div>
      <LiveRefresh />
      <PageHeader
        title="Notifications"
        description="Requests, sessions, messages and feedback. Choose what you receive in Settings."
        actions={<MarkAllReadButton userId={profile.id} disabled={!unread} />}
      />
      <nav aria-label="Notification filter" className="mb-5 inline-flex rounded-lg bg-muted p-1">
        {(["all", "unread"] as const).map((f) => (
          <Link
            key={f}
            href={`/notifications${f === "unread" ? "?filter=unread" : ""}`}
            aria-current={filter === f ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium",
              filter === f ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f === "all" ? "All" : "Unread"}
            {f === "unread" && unread ? <span className="rounded-full bg-primary px-1.5 text-[11px] leading-5 text-primary-foreground">{unread}</span> : null}
          </Link>
        ))}
      </nav>
      {(items ?? []).length === 0 ? (
        <EmptyState icon={Bell} title={filter === "unread" ? "You're all caught up" : "No notifications yet"} description="Activity on your requests and sessions appears here." />
      ) : (
        <NotificationList items={items ?? []} />
      )}
    </div>
  );
}
