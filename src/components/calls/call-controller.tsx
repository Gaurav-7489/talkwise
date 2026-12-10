"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Info, Loader2, Phone, PhoneOff, Video } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserAvatar } from "@/components/shared/user-avatar";

const CallRoom = dynamic(() => import("./call-room").then((m) => m.CallRoom), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-video items-center justify-center rounded-xl border bg-slate-950 text-sm text-white">
      <Loader2 className="mr-2 size-4 animate-spin" /> Preparing call…
    </div>
  ),
});

type Call = {
  id: string;
  status: "ringing" | "accepted" | "rejected" | "missed" | "ended" | "cancelled";
  call_type: "voice" | "video";
  caller_id: string | null;
  callee_id: string | null;
  answered_at: string | null;
};

type Person = { display_name: string; avatar_url: string | null };

const CALL_COLUMNS = "id, status, call_type, caller_id, callee_id, answered_at";

export function CallController({
  sessionId,
  userId,
  me,
  other,
  canCall,
  callsConfigured,
  sessionActiveOrScheduled,
}: {
  sessionId: string;
  userId: string;
  me: Person;
  other: Person;
  canCall: boolean;
  callsConfigured: boolean;
  sessionActiveOrScheduled: boolean;
}) {
  const supabase = getSupabaseBrowserClient();
  const [call, setCall] = useState<Call | null>(null);
  const [starting, setStarting] = useState<"voice" | "video" | null>(null);
  // Keyed by call id so that stale credentials or errors never leak into a later call.
  const [joined, setJoined] = useState<{ callId: string; token?: string; url?: string; error?: string } | null>(null);
  const joiningFor = useRef<string | null>(null);
  const current = call?.status === "accepted" && joined?.callId === call.id ? joined : null;
  const credentials = current?.token && current.url ? { token: current.token, url: current.url } : null;
  const joinError = current?.error ?? null;

  const applyCall = useCallback(
    (next: Call) => {
      setCall((cur) => {
        if (next.status === "ringing" || next.status === "accepted") return next;
        if (cur?.id === next.id) {
          if (next.status === "rejected" && next.caller_id === userId) toast.info(`${other.display_name} declined the call`);
          if (next.status === "missed" && next.caller_id === userId) toast.info(`${other.display_name} did not answer`);
          if (next.status === "ended" && cur.status === "accepted") toast("Call ended");
        }
        return cur?.id === next.id ? null : cur;
      });
    },
    [userId, other.display_name],
  );

  // Current live call + realtime updates for this session.
  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const loadCurrent = async () => {
      const { data } = await supabase
        .from("calls")
        .select(CALL_COLUMNS)
        .eq("session_id", sessionId)
        .in("status", ["ringing", "accepted"])
        .order("created_at", { ascending: false })
        .limit(1);
      if (!cancelled) setCall((cur) => (data?.[0] as Call | undefined) ?? (cur?.status === "ringing" || cur?.status === "accepted" ? null : cur));
    };
    // Subscribe first, then load, so no change can slip between the two.
    channel = supabase
      .channel(`session-calls:${sessionId}:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "calls", filter: `session_id=eq.${sessionId}` }, (payload) => {
        if (payload.eventType === "DELETE") return;
        applyCall(payload.new as Call);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void loadCurrent();
      });
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [supabase, sessionId, userId, applyCall]);

  // A ringing call stops ringing after 45 seconds (the server marks it missed).
  useEffect(() => {
    if (call?.status !== "ringing") return;
    const t = setTimeout(() => void supabase.rpc("run_maintenance"), 47_000);
    return () => clearTimeout(t);
  }, [call?.status, call?.id, supabase]);

  // Join the media room once the call is accepted.
  useEffect(() => {
    if (call?.status !== "accepted") {
      joiningFor.current = null;
      return;
    }
    if (joiningFor.current === call.id) return;
    joiningFor.current = call.id;
    const callId = call.id;
    (async () => {
      const res = await fetch("/api/livekit/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callId: call.id }),
      }).catch(() => null);
      if (!res) {
        setJoined({ callId, error: "Network error while joining the call. Check your connection." });
        joiningFor.current = null;
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { token?: string; url?: string; error?: string };
      if (!res.ok || !body.token || !body.url) {
        setJoined({
          callId,
          error:
            body.error === "livekit_not_configured"
              ? "Voice and video calls are not configured on this server."
              : "You could not join this call. It may have ended.",
        });
        return;
      }
      setJoined({ callId, token: body.token, url: body.url });
    })();
  }, [call?.status, call?.id]);

  async function startCall(type: "voice" | "video") {
    setStarting(type);
    const { data, error } = await supabase.rpc("start_call", { p_session_id: sessionId, p_call_type: type });
    setStarting(null);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    setCall({ id: data as string, status: "ringing", call_type: type, caller_id: userId, callee_id: null, answered_at: null });
  }

  const endCall = useCallback(async () => {
    if (!call) return;
    const id = call.id;
    setJoined(null);
    setCall(null);
    const { error } = await supabase.rpc("end_call", { p_call_id: id });
    if (error && error.message !== "call_not_found") toast.error(friendlyError(error));
  }, [call, supabase]);

  async function answer(accept: boolean) {
    if (!call) return;
    const { error } = await supabase.rpc("respond_to_call", { p_call_id: call.id, p_accept: accept });
    if (error) {
      toast.error(friendlyError(error));
      setCall(null);
    } else if (!accept) {
      setCall(null);
    }
  }

  if (!callsConfigured) {
    return (
      <Alert variant="info">
        <Info />
        <AlertTitle>Voice and video calls are not set up</AlertTitle>
        <AlertDescription>
          Calling needs a LiveKit server. An administrator can add the LiveKit settings to enable it. You can still use chat for this session.
        </AlertDescription>
      </Alert>
    );
  }

  if (call?.status === "accepted") {
    if (joinError) {
      return (
        <Alert variant="destructive">
          <AlertTitle>Could not join the call</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            {joinError}
            <Button size="sm" variant="outline" onClick={() => void endCall()}>
              <PhoneOff /> End call
            </Button>
          </AlertDescription>
        </Alert>
      );
    }
    if (!credentials) {
      return (
        <div className="flex aspect-video items-center justify-center rounded-xl border bg-slate-950 text-sm text-white">
          <Loader2 className="mr-2 size-4 animate-spin" /> Joining call…
        </div>
      );
    }
    return (
      <CallRoom
        token={credentials.token}
        serverUrl={credentials.url}
        callType={call.call_type}
        answeredAt={call.answered_at}
        me={me}
        other={other}
        onLeave={() => void endCall()}
      />
    );
  }

  if (call?.status === "ringing") {
    const outgoing = call.caller_id === userId;
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-surface p-6 text-center" aria-live="polite">
        <UserAvatar name={other.display_name} src={other.avatar_url} className="size-16 animate-pulse text-lg" />
        <div>
          <p className="font-semibold">{outgoing ? `Calling ${other.display_name}…` : `${other.display_name} is calling`}</p>
          <p className="text-sm text-muted-foreground">{call.call_type === "video" ? "Video call" : "Voice call"} · rings for up to 45 seconds</p>
        </div>
        {outgoing ? (
          <Button variant="destructive" onClick={() => void endCall()}>
            <PhoneOff /> Cancel call
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button variant="destructive" onClick={() => void answer(false)}>
              <PhoneOff /> Decline
            </Button>
            <Button className="bg-success hover:bg-success/90" onClick={() => void answer(true)}>
              {call.call_type === "video" ? <Video /> : <Phone />} Accept
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!sessionActiveOrScheduled) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" onClick={() => void startCall("voice")} disabled={!canCall || starting !== null}>
        {starting === "voice" ? <Loader2 className="animate-spin" /> : <Phone />} Voice call
      </Button>
      <Button variant="outline" onClick={() => void startCall("video")} disabled={!canCall || starting !== null}>
        {starting === "video" ? <Loader2 className="animate-spin" /> : <Video />} Video call
      </Button>
      {!canCall && <p className="text-xs text-muted-foreground">Calling is unavailable for this session.</p>}
    </div>
  );
}
