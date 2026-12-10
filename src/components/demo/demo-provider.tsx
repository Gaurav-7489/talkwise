"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { setNavigator, tickPresence } from "@/lib/demo/store";
import { CallOverlay } from "@/components/demo/call-overlay";
import { Skeleton } from "@/components/ui/skeleton";

const noop = () => () => {};

/** True only after hydration, so localStorage-backed data never renders on the server. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();

  useEffect(() => {
    setNavigator((href) => router.push(href));
    return () => setNavigator(null);
  }, [router]);

  useEffect(() => {
    // Members come and go every so often, so "active now" feels alive.
    const id = window.setInterval(tickPresence, 40_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {hydrated ? children : <ShellSkeleton />}
      {hydrated && <CallOverlay />}
    </MotionConfig>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh" aria-busy="true" aria-label="Loading TalkWise">
      <div className="hidden w-64 border-r bg-surface lg:block" />
      <div className="flex-1 space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
