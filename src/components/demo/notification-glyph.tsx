import { Bell, CalendarClock, CheckCircle2, Inbox, MessageSquare, PhoneIncoming, Sparkles, Star, XCircle } from "lucide-react";
import type { NotificationType } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

const MAP: Record<NotificationType, { icon: typeof Bell; tone: string }> = {
  request_received: { icon: Inbox, tone: "bg-primary-soft text-primary-soft-foreground" },
  request_accepted: { icon: CheckCircle2, tone: "bg-success-soft text-success-soft-foreground" },
  request_declined: { icon: XCircle, tone: "bg-muted text-muted-foreground" },
  message: { icon: MessageSquare, tone: "bg-primary-soft text-primary-soft-foreground" },
  session_reminder: { icon: CalendarClock, tone: "bg-warning-soft text-warning-soft-foreground" },
  session_completed: { icon: CheckCircle2, tone: "bg-success-soft text-success-soft-foreground" },
  feedback: { icon: Star, tone: "bg-warning-soft text-warning-soft-foreground" },
  match: { icon: Sparkles, tone: "bg-primary-soft text-primary-soft-foreground" },
  call: { icon: PhoneIncoming, tone: "bg-success-soft text-success-soft-foreground" },
  system: { icon: Bell, tone: "bg-muted text-muted-foreground" },
};

export function NotificationGlyph({ type, className }: { type: NotificationType; className?: string }) {
  const { icon: Icon, tone } = MAP[type] ?? MAP.system;
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", tone, className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
