import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shows a genuine average rating, or a "New" state when there is no feedback yet. */
export function RatingBadge({ avg, count, className }: { avg: number | string | null; count: number; className?: string }) {
  if (!count || avg === null) {
    return <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>New helper · no ratings yet</span>;
  }
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-3.5 fill-warning text-warning" aria-hidden />
      <span className="font-medium tabular-nums">{Number(avg).toFixed(1)}</span>
      <span className="text-muted-foreground">({count})</span>
      <span className="sr-only">average rating from {count} reviews</span>
    </span>
  );
}
