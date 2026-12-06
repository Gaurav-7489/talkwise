"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { browserDb } from "@/lib/supabase/client";
export function useResource<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((value) => {
        setData(value);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Unable to load this page.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, version]);
  return { data, error, loading, reload };
}
export function useLiveRefresh(
  tables: string[],
  refresh: () => void,
  filter?: string,
) {
  const callback = useRef(refresh);
  useEffect(() => {
    callback.current = refresh;
  }, [refresh]);
  const signature = tables.join(",");
  useEffect(() => {
    const db = browserDb();
    let channel = db.channel(`refresh-${crypto.randomUUID()}`);
    signature.split(",").forEach((table) => {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table, ...(filter ? { filter } : {}) },
        () => callback.current(),
      );
    });
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") callback.current();
    });
    const timer = setInterval(() => callback.current(), 12000);
    return () => {
      clearInterval(timer);
      void db.removeChannel(channel);
    };
  }, [signature, filter]);
}
