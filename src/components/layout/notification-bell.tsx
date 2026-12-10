"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLive } from "@/components/providers/live-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NotificationIcon } from "@/components/notifications/notification-icon";

type Row = {
  id: string;
  type: string;
  title: string;
  content: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationBell() {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const { counts, refreshCounts, userId, version } = useLive();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Row[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    supabase
      .from("notifications")
      .select("id, type, title, content, link, is_read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (active) setItems(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [open, supabase, userId, version]);

  async function openItem(n: Row) {
    if (!n.is_read) {
      await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
      refreshCounts();
    }
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
    setItems((cur) => cur?.map((n) => ({ ...n, is_read: true })) ?? cur);
    refreshCounts();
  }

  const unread = counts.notifications;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
          <Bell />
          {unread > 0 && (
            <span className="absolute top-1 right-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          <Button variant="ghost" size="sm" onClick={markAll} disabled={unread === 0}>
            <CheckCheck /> Mark all read
          </Button>
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-96 overflow-y-auto p-1">
          {items === null ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">You are all caught up.</p>
          ) : (
            items.map((n) => (
              <DropdownMenuItem key={n.id} onSelect={() => openItem(n)} className="items-start gap-3 py-2.5">
                <NotificationIcon type={n.type} />
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm", !n.is_read && "font-semibold")}>{n.title}</p>
                  {n.content && <p className="line-clamp-2 text-xs text-muted-foreground">{n.content}</p>}
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </p>
                </div>
                {!n.is_read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
              </DropdownMenuItem>
            ))
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <Link href="/notifications" className="block px-3 py-2.5 text-center text-sm font-medium text-primary hover:bg-accent" onClick={() => setOpen(false)}>
          View all notifications
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
