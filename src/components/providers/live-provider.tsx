"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, PhoneOff, Video } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/shared/user-avatar";
import { friendlyError } from "@/lib/errors";

export type UnreadCounts = { messages: number; notifications: number; requests: number };

type LiveContextValue = {
  userId: string;
  counts: UnreadCounts;
  refreshCounts: () => void;
  /** Increments whenever a realtime event that may affect page data arrives. */
  version: number;
};

const LiveContext = createContext<LiveContextValue | null>(null);

export function useLive() {
  const ctx = useContext(LiveContext);
  if (!ctx) throw new Error("useLive must be used inside LiveProvider");
  return ctx;
}

type IncomingCall = {
  id: string;
  session_id: string;
  call_type: "voice" | "video";
  caller: { display_name: string; avatar_url: string | null } | null;
};

export function LiveProvider({
  userId,
  initialCounts,
  children,
}: {
  userId: string;
  initialCounts: UnreadCounts;
  children: React.ReactNode;
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [counts, setCounts] = useState<UnreadCounts>(initialCounts);
  const [version, setVersion] = useState(0);
  const [incoming, setIncoming] = useState<IncomingCall | null>(null);
  const [answering, setAnswering] = useState(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshCounts = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(async () => {
      const { data } = await supabase.rpc("unread_counts");
      if (data && typeof data === "object") setCounts(data as UnreadCounts);
    }, 250);
  }, [supabase]);

  const showIncoming = useCallback(
    async (call: { id: string; session_id: string; call_type: string; caller_id: string | null; status: string; created_at: string }) => {
      if (call.status !== "ringing") return;
      if (Date.now() - new Date(call.created_at).getTime() > 45_000) return;
      const { data: caller } = call.caller_id
        ? await supabase.from("profiles").select("display_name, avatar_url").eq("id", call.caller_id).maybeSingle()
        : { data: null };
      setIncoming({ id: call.id, session_id: call.session_id, call_type: call.call_type as "voice" | "video", caller });
    },
    [supabase],
  );

  // Realtime subscriptions scoped to this user (RLS filters every event).
  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session?.access_token) await supabase.realtime.setAuth(data.session.access_token);

      channel = supabase
        .channel(`user-live:${userId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (payload) => {
          refreshCounts();
          setVersion((v) => v + 1);
          if (payload.eventType === "INSERT") {
            const n = payload.new as { type: string; title: string; content: string; link: string | null };
            if (n.type !== "incoming_call" && n.type !== "new_message") {
              toast(n.title, {
                description: n.content,
                action: n.link ? { label: "View", onClick: () => router.push(n.link!) } : undefined,
              });
            }
          }
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "match_requests", filter: `helper_id=eq.${userId}` }, () => {
          refreshCounts();
          setVersion((v) => v + 1);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "match_requests", filter: `learner_id=eq.${userId}` }, () => {
          setVersion((v) => v + 1);
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
          refreshCounts();
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversation_members", filter: `user_id=eq.${userId}` }, () => {
          refreshCounts();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => {
          setVersion((v) => v + 1);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "calls", filter: `callee_id=eq.${userId}` }, (payload) => {
          const call = payload.new as {
            id: string;
            session_id: string;
            call_type: string;
            caller_id: string | null;
            status: string;
            created_at: string;
          };
          if (payload.eventType === "INSERT") void showIncoming(call);
          if (payload.eventType === "UPDATE" && call.status !== "ringing") {
            setIncoming((cur) => (cur?.id === call.id ? null : cur));
          }
        })
        .subscribe();

      // A call may already be ringing when the page loads.
      const { data: ringing } = await supabase
        .from("calls")
        .select("id, session_id, call_type, caller_id, status, created_at")
        .eq("callee_id", userId)
        .eq("status", "ringing")
        .order("created_at", { ascending: false })
        .limit(1);
      if (!cancelled && ringing?.[0]) void showIncoming(ringing[0]);
    })();

    // Keep the realtime socket authorised after token refreshes.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) void supabase.realtime.setAuth(session.access_token);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  }, [supabase, userId, refreshCounts, showIncoming, router]);

  // Presence heartbeat: genuine "last active" timestamp while the app is open.
  useEffect(() => {
    const beat = () => {
      if (document.visibilityState === "visible") void supabase.rpc("touch_last_seen");
    };
    beat();
    const interval = setInterval(beat, 60_000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [supabase]);

  // Opportunistic maintenance (expiry, reminders) in case pg_cron is not enabled.
  useEffect(() => {
    void supabase.rpc("run_maintenance");
    const interval = setInterval(() => void supabase.rpc("run_maintenance"), 5 * 60_000);
    return () => clearInterval(interval);
  }, [supabase]);

  // Auto-dismiss a ringing call after 45 seconds.
  useEffect(() => {
    if (!incoming) return;
    const t = setTimeout(() => setIncoming(null), 45_000);
    return () => clearTimeout(t);
  }, [incoming]);

  async function answer(accept: boolean) {
    if (!incoming) return;
    setAnswering(true);
    const { error } = await supabase.rpc("respond_to_call", { p_call_id: incoming.id, p_accept: accept });
    setAnswering(false);
    const call = incoming;
    setIncoming(null);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    if (accept) router.push(`/sessions/${call.session_id}?call=${call.id}`);
  }

  const value = useMemo(() => ({ userId, counts, refreshCounts, version }), [userId, counts, refreshCounts, version]);

  return (
    <LiveContext.Provider value={value}>
      {children}
      <Dialog open={Boolean(incoming)} onOpenChange={(open) => !open && !answering && answer(false)}>
        <DialogContent hideClose className="max-w-sm text-center" aria-live="assertive">
          <DialogHeader className="items-center">
            <UserAvatar name={incoming?.caller?.display_name} src={incoming?.caller?.avatar_url} className="size-16 text-lg" />
            <DialogTitle className="mt-3">{incoming?.caller?.display_name ?? "A member"} is calling</DialogTitle>
            <DialogDescription>Incoming {incoming?.call_type === "video" ? "video" : "voice"} call</DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex justify-center gap-3">
            <Button variant="destructive" onClick={() => answer(false)} disabled={answering}>
              <PhoneOff /> Decline
            </Button>
            <Button onClick={() => answer(true)} disabled={answering} className="bg-success hover:bg-success/90">
              {incoming?.call_type === "video" ? <Video /> : <Phone />} Accept
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </LiveContext.Provider>
  );
}
