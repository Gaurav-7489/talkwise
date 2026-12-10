"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLive } from "@/components/providers/live-provider";
import { NotificationIcon } from "@/components/notifications/notification-icon";
import { LocalTime } from "@/components/shared/local-time";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  content: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export function MarkAllReadButton({ userId, disabled }: { userId: string; disabled: boolean }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const { refreshCounts } = useLive();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      disabled={disabled || busy}
      onClick={async () => {
        setBusy(true);
        const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
        setBusy(false);
        if (error) toast.error("Could not update notifications");
        refreshCounts();
        router.refresh();
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <CheckCheck />} Mark all as read
    </Button>
  );
}

export function NotificationList({ items }: { items: NotificationRow[] }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const { refreshCounts } = useLive();
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  async function open(n: NotificationRow) {
    if (!n.is_read) {
      await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
      refreshCounts();
    }
    if (n.link) router.push(n.link);
    else router.refresh();
  }

  async function remove(id: string) {
    setHidden((h) => new Set(h).add(id));
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) {
      toast.error("Could not delete the notification");
      setHidden((h) => {
        const next = new Set(h);
        next.delete(id);
        return next;
      });
    }
    refreshCounts();
  }

  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-surface">
      {items
        .filter((n) => !hidden.has(n.id))
        .map((n) => (
          <li key={n.id} className={cn("group flex items-start gap-3 px-4 py-3", !n.is_read && "bg-primary-soft/40")}>
            <button type="button" onClick={() => void open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
              <NotificationIcon type={n.type} />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm", n.is_read ? "font-medium" : "font-semibold")}>
                  {!n.is_read && <span className="sr-only">Unread: </span>}
                  {n.title}
                </span>
                {n.content && <span className="block text-sm break-words text-muted-foreground">{n.content}</span>}
                <LocalTime iso={n.created_at} mode="relative" className="mt-0.5 block text-xs text-muted-foreground" />
              </span>
              {!n.is_read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />}
            </button>
            <Button size="icon-sm" variant="ghost" aria-label={`Delete notification: ${n.title}`} onClick={() => void remove(n.id)}>
              <Trash2 />
            </Button>
          </li>
        ))}
    </ul>
  );
}
