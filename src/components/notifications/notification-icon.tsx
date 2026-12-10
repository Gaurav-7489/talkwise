import {
  Bell,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  Inbox,
  MessageSquare,
  PhoneIncoming,
  PhoneMissed,
  Sparkles,
  Star,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const MAP: Record<string, { icon: typeof Bell; tone: string }> = {
  request_received: { icon: Inbox, tone: "bg-primary-soft text-primary-soft-foreground" },
  request_accepted: { icon: CheckCircle2, tone: "bg-success-soft text-success-soft-foreground" },
  request_rejected: { icon: XCircle, tone: "bg-muted text-muted-foreground" },
  request_cancelled: { icon: XCircle, tone: "bg-muted text-muted-foreground" },
  request_expired: { icon: XCircle, tone: "bg-muted text-muted-foreground" },
  session_cancelled: { icon: CalendarX, tone: "bg-warning-soft text-warning-soft-foreground" },
  session_upcoming: { icon: CalendarClock, tone: "bg-primary-soft text-primary-soft-foreground" },
  session_started: { icon: CalendarClock, tone: "bg-success-soft text-success-soft-foreground" },
  session_completed: { icon: CheckCircle2, tone: "bg-success-soft text-success-soft-foreground" },
  new_message: { icon: MessageSquare, tone: "bg-primary-soft text-primary-soft-foreground" },
  incoming_call: { icon: PhoneIncoming, tone: "bg-success-soft text-success-soft-foreground" },
  missed_call: { icon: PhoneMissed, tone: "bg-destructive-soft text-destructive-soft-foreground" },
  match_available: { icon: Sparkles, tone: "bg-primary-soft text-primary-soft-foreground" },
  feedback_reminder: { icon: Star, tone: "bg-warning-soft text-warning-soft-foreground" },
  feedback_received: { icon: Star, tone: "bg-warning-soft text-warning-soft-foreground" },
};

export function NotificationIcon({ type, className }: { type: string; className?: string }) {
  const entry = MAP[type] ?? { icon: Bell, tone: "bg-muted text-muted-foreground" };
  const Icon = entry.icon;
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", entry.tone, className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
