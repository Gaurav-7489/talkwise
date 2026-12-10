"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { isToday, isYesterday } from "date-fns";
import { BellOff, Check, CheckCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { NotificationGlyph } from "@/components/demo/notification-glyph";
import { deleteNotification, markAllNotificationsRead, markNotificationRead, useDemo } from "@/lib/demo/store";
import type { AppNotification } from "@/lib/demo/types";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NotificationsView() {
  const state = useDemo();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const unread = state.notifications.filter((n) => !n.read).length;
  const list = state.notifications.filter((n) => filter === "all" || !n.read);
  const groups: { label: string; items: AppNotification[] }[] = [
    { label: "Today", items: list.filter((n) => isToday(new Date(n.at))) },
    { label: "Yesterday", items: list.filter((n) => isYesterday(new Date(n.at))) },
    { label: "Earlier", items: list.filter((n) => !isToday(new Date(n.at)) && !isYesterday(new Date(n.at))) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description={unread ? `You have ${unread} unread notification${unread === 1 ? "" : "s"}.` : "You're all caught up."}
        actions={
          <Button variant="outline" size="sm" onClick={() => markAllNotificationsRead()} disabled={!unread}>
            <CheckCheck /> Mark all as read
          </Button>
        }
      />
      <div className="mb-4 inline-flex rounded-lg border bg-surface p-0.5" role="radiogroup" aria-label="Filter">
        {(["all", "unread"] as const).map((f) => (
          <button
            key={f}
            role="radio"
            aria-checked={filter === f}
            onClick={() => setFilter(f)}
            className={cn("rounded-md px-3 py-1 text-sm font-medium capitalize transition-colors", filter === f ? "bg-muted" : "text-muted-foreground hover:text-foreground")}
          >
            {f}
            {f === "unread" && unread > 0 && ` (${unread})`}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={BellOff} title={filter === "unread" ? "No unread notifications" : "No notifications"} description="New requests, messages and reminders will appear here." />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h2>
              <ul className="divide-y overflow-hidden rounded-xl border bg-surface shadow-card">
                <AnimatePresence initial={false}>
                  {g.items.map((n) => (
                    <motion.li key={n.id} layout exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}>
                      <Row n={n} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ n }: { n: AppNotification }) {
  const router = useRouter();
  return (
    <div className={cn("group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50", !n.read && "bg-primary-soft/40")}>
      <button
        className="flex min-w-0 flex-1 items-start gap-3 text-left"
        onClick={() => {
          markNotificationRead(n.id);
          if (n.link) router.push(n.link);
        }}
      >
        <NotificationGlyph type={n.type} />
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm", !n.read ? "font-semibold" : "font-medium")}>{n.title}</p>
          <p className="truncate text-sm text-muted-foreground">{n.body}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{relativeTime(n.at)}</p>
        </div>
      </button>
      <div className="flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {!n.read && (
          <Button size="icon-sm" variant="ghost" aria-label="Mark as read" onClick={() => markNotificationRead(n.id)}>
            <Check />
          </Button>
        )}
        <Button size="icon-sm" variant="ghost" aria-label="Delete notification" onClick={() => deleteNotification(n.id)}>
          <Trash2 />
        </Button>
      </div>
      {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary sm:group-hover:hidden" aria-label="Unread" />}
    </div>
  );
}
