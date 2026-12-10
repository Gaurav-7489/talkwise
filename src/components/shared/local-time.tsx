"use client";

import { useSyncExternalStore } from "react";
import { relativeTime, sessionTime } from "@/lib/format";
import { format } from "date-fns";

const subscribe = () => () => {};

/**
 * Renders a timestamp in the viewer's own timezone. The server render uses a
 * stable ISO-based fallback, then the client swaps in the local format.
 */
export function LocalTime({ iso, mode = "session", className }: { iso: string; mode?: "session" | "relative" | "date" | "datetime"; className?: string }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const d = new Date(iso);
  let text: string;
  if (!isClient) {
    text = iso.slice(0, 10);
  } else if (mode === "relative") {
    text = relativeTime(iso);
  } else if (mode === "date") {
    text = format(d, "d MMM yyyy");
  } else if (mode === "datetime") {
    text = format(d, "d MMM yyyy, p");
  } else {
    text = sessionTime(iso);
  }
  return (
    <time dateTime={iso} className={className} title={isClient ? d.toLocaleString() : undefined}>
      {text}
    </time>
  );
}
