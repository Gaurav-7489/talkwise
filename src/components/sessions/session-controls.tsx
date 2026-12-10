"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Play, UserX, XCircle } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatClock } from "@/lib/utils";

type Action = "start" | "complete" | "cancel" | "no_show";

const RPC = {
  start: "start_session",
  complete: "complete_session",
  cancel: "cancel_session",
  no_show: "mark_session_no_show",
} as const;

const SUCCESS: Record<Action, string> = {
  start: "Session started",
  complete: "Session completed",
  cancel: "Session cancelled",
  no_show: "Session marked as no-show",
};

export function SessionTimer({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  const secs = now === null ? 0 : (now - new Date(startedAt).getTime()) / 1000;
  return (
    <span className="font-mono tabular-nums" aria-label="Session duration">
      {now === null ? "--:--" : formatClock(secs)}
    </span>
  );
}

export function SessionControls({
  sessionId,
  status,
  scheduledAt,
  canStart,
}: {
  sessionId: string;
  status: string;
  scheduledAt: string;
  canStart: boolean;
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [busy, setBusy] = useState<Action | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const i = setInterval(tick, 30_000);
    return () => clearInterval(i);
  }, []);

  async function run(action: Action) {
    setBusy(action);
    const { error } = await supabase.rpc(RPC[action], { p_session_id: sessionId });
    setBusy(null);
    if (error) {
      toast.error(friendlyError(error));
    } else {
      toast.success(SUCCESS[action]);
      if (action === "complete") router.replace(`/sessions/${sessionId}?feedback=1`);
    }
    router.refresh();
  }

  const scheduled = new Date(scheduledAt).getTime();
  const startable = now !== null && scheduled - now <= 15 * 60_000;
  const noShowAllowed = now !== null && now - scheduled >= 10 * 60_000;

  if (status === "scheduled") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void run("start")} disabled={!canStart || !startable || busy !== null} title={!startable ? "Available 15 minutes before the scheduled time" : undefined}>
          {busy === "start" ? <Loader2 className="animate-spin" /> : <Play />} Start session
        </Button>
        <ConfirmAction
          trigger={
            <Button variant="outline" disabled={busy !== null}>
              <XCircle /> Cancel session
            </Button>
          }
          title="Cancel this session?"
          description="Your partner is notified. This cannot be undone; you can send a new request later."
          confirmLabel="Cancel session"
          onConfirm={() => void run("cancel")}
        />
        {noShowAllowed && (
          <ConfirmAction
            trigger={
              <Button variant="ghost" disabled={busy !== null}>
                <UserX /> Mark as no-show
              </Button>
            }
            title="Mark this session as a no-show?"
            description="Use this when the session did not take place. Your partner is notified."
            confirmLabel="Mark as no-show"
            onConfirm={() => void run("no_show")}
          />
        )}
        {!startable && now !== null && <p className="w-full text-xs text-muted-foreground">You can start the session up to 15 minutes before the scheduled time.</p>}
      </div>
    );
  }

  if (status === "active") {
    return (
      <ConfirmAction
        trigger={
          <Button disabled={busy !== null} className="bg-success hover:bg-success/90">
            {busy === "complete" ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Complete session
          </Button>
        }
        title="Complete this session?"
        description="Any live call ends, the duration is recorded and you can both leave feedback."
        confirmLabel="Complete session"
        destructive={false}
        onConfirm={() => void run("complete")}
      />
    );
  }

  return null;
}

function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  destructive = true,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  destructive?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Go back</AlertDialogCancel>
          <AlertDialogAction destructive={destructive} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
