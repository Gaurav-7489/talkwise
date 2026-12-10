import { format, formatDistanceToNow, isToday, isTomorrow } from "date-fns";

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}

export function sessionTime(iso: string): string {
  const d = new Date(iso);
  if (isToday(d)) return `Today, ${format(d, "p")}`;
  if (isTomorrow(d)) return `Tomorrow, ${format(d, "p")}`;
  return format(d, "EEE d MMM, p");
}

export function durationSeconds(start: string | null, end: string | null): number {
  if (!start || !end) return 0;
  return Math.max(0, (new Date(end).getTime() - new Date(start).getTime()) / 1000);
}
