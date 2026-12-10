"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useLive } from "@/components/providers/live-provider";

/** Re-renders the current server page when relevant realtime events arrive. */
export function LiveRefresh() {
  const { version } = useLive();
  const router = useRouter();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => router.refresh(), 300);
    return () => clearTimeout(t);
  }, [version, router]);
  return null;
}
