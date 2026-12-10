"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarClock,
  CalendarX2,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  MessageSquareText,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Star,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { MethodLabel, SectionTitle, Stars } from "@/components/demo/bits";
import { ChatThread } from "@/components/demo/chat-thread";
import { FeedbackDialog, ReportDialog, RequestDialog } from "@/components/demo/dialogs";
import { STATUS_VARIANT } from "@/components/demo/session-row";
import {
  cancelSession,
  completeSession,
  openConversation,
  rescheduleSession,
  startCall,
  startSession,
  updateSessionNotes,
  useDemo,
} from "@/lib/demo/store";
import { findPerson, findTopic } from "@/lib/demo/selectors";
import type { Feedback } from "@/lib/demo/types";
import { SESSION_STATUS_LABEL } from "@/lib/constants";
import { sessionTime } from "@/lib/format";
import { formatClock } from "@/lib/utils";

export function SessionDetailView({ id, openFeedback = false }: { id: string; openFeedback?: boolean }) {
  const state = useDemo();
  const router = useRouter();
  const session = state.sessions.find((s) => s.id === id);
  const [feedbackOpen, setFeedbackOpen] = useState(openFeedback);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [rebookOpen, setRebookOpen] = useState(false);

  if (!session) {
    return (
      <EmptyState
        icon={CalendarX2}
        title="Session not found"
        description="It may have been removed when the demo data was reset."
        action={
          <Button asChild>
            <Link href="/sessions">Back to sessions</Link>
          </Button>
        }
      />
    );
  }

  const partner = findPerson(state, session.partnerId);
  const topic = findTopic(state, session.topicId);
  const conversation = state.conversations.find((c) => c.partnerId === session.partnerId);
  const open = session.status === "scheduled" || session.status === "active";
  const callKind = session.method === "voice" ? "voice" : "video";

  function joinCall() {
    if (session!.status === "scheduled") startSession(session!.id);
    startCall(session!.partnerId, callKind, session!.id);
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/sessions">
          <ArrowLeft /> All sessions
        </Link>
      </Button>

      <Card className="overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-[var(--series-1)] to-[var(--series-2)]" aria-hidden />
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={STATUS_VARIANT[session.status]} className={session.status === "active" ? "animate-pulse" : undefined}>
                {session.status === "active" ? "Live now" : SESSION_STATUS_LABEL[session.status]}
              </Badge>
              <Badge variant="outline">{session.role === "learning" ? "You're learning" : "You're helping"}</Badge>
            </div>
            <h1 className="mt-2 text-2xl font-semibold">{topic?.name ?? "Session"}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {partner && (
                <Link href={`/u/${partner.username}`} className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary">
                  <PersonAvatar name={partner.name} hue={partner.hue} size="xs" status={presenceOf(partner)} />
                  {partner.name}
                </Link>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-4" aria-hidden />
                {sessionTime(session.scheduledAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden />
                {session.durationMins} min
              </span>
              <MethodLabel method={session.method} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session.status === "active" && session.startedAt && <LiveTimer since={session.startedAt} />}
            {open && session.method !== "chat" && (
              <Button onClick={joinCall}>
                {callKind === "video" ? <Video /> : <Phone />} Join {callKind} call
              </Button>
            )}
            {session.status === "scheduled" && (
              <Button
                variant={session.method === "chat" ? "default" : "outline"}
                onClick={() => {
                  startSession(session.id);
                  toast.success("Session started", { description: "The timer is running." });
                }}
              >
                <Play /> Start session
              </Button>
            )}
            {session.status === "active" && (
              <Button variant="outline" onClick={() => setCompleteOpen(true)}>
                <CheckCircle2 /> Complete
              </Button>
            )}
            {session.status === "scheduled" && (
              <>
                <Button variant="ghost" onClick={() => setRescheduleOpen(true)}>
                  <RefreshCw /> Reschedule
                </Button>
                <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setCancelOpen(true)}>
                  Cancel
                </Button>
              </>
            )}
            {session.status === "completed" && !session.feedbackGiven && (
              <Button onClick={() => setFeedbackOpen(true)}>
                <Star /> Leave feedback
              </Button>
            )}
            {(session.status === "completed" || session.status === "cancelled") && partner && (
              <Button variant="outline" onClick={() => setRebookOpen(true)}>
                <Repeat /> Book again
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Agenda key={session.id} items={session.agenda} />
          <Notes key={`n-${session.id}`} sessionId={session.id} initial={session.notes} readOnly={session.status === "cancelled"} />
          {(session.feedbackGiven || session.feedbackReceived) && (
            <Card>
              <SectionTitle title="Feedback" />
              <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
                <FeedbackBox title="You gave" feedback={session.feedbackGiven} empty="You haven't rated this session yet." />
                <FeedbackBox title={`${partner?.name.split(" ")[0] ?? "Partner"} gave you`} feedback={session.feedbackReceived} empty="Waiting for their feedback." />
              </div>
            </Card>
          )}
          {partner && (
            <button onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
              <Flag className="size-3.5" aria-hidden /> Report a problem with this session
            </button>
          )}
        </div>

        <Card className="flex h-[32rem] flex-col overflow-hidden lg:sticky lg:top-24">
          {conversation ? (
            <ChatThread conversationId={conversation.id} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <MessageSquareText className="size-8 text-muted-foreground" aria-hidden />
              <p className="mt-3 font-medium">No messages yet</p>
              <Button className="mt-4" variant="outline" onClick={() => router.push(`/messages/${openConversation(session.partnerId)}`)}>
                Start a conversation
              </Button>
            </div>
          )}
        </Card>
      </div>

      <AlertDialog open={completeOpen} onOpenChange={setCompleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this session as complete?</AlertDialogTitle>
            <AlertDialogDescription>It will count towards your progress and you&apos;ll be asked for feedback.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                completeSession(session.id);
                toast.success("Session completed 🎉", { description: "Your progress has been updated." });
                setFeedbackOpen(true);
              }}
            >
              Complete session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this session?</AlertDialogTitle>
            <AlertDialogDescription>{partner?.name ?? "Your partner"} will be notified. You can book again later.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                cancelSession(session.id);
                toast("Session cancelled");
              }}
            >
              Cancel session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {rescheduleOpen && <RescheduleDialog sessionId={session.id} current={session.scheduledAt} open={rescheduleOpen} onOpenChange={setRescheduleOpen} />}
      <FeedbackDialog sessionId={session.id} partnerName={partner?.name ?? "your partner"} open={feedbackOpen && session.status === "completed" && !session.feedbackGiven} onOpenChange={setFeedbackOpen} />
      {partner && <ReportDialog person={partner} open={reportOpen} onOpenChange={setReportOpen} />}
      {partner && rebookOpen && <RequestDialog person={partner} open={rebookOpen} onOpenChange={setRebookOpen} initialTopicId={session.topicId} />}
    </div>
  );
}

function LiveTimer({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-md bg-success-soft px-3 font-mono text-sm font-semibold text-success-soft-foreground tabular-nums" aria-label="Session time">
      <span className="size-2 animate-pulse rounded-full bg-success" aria-hidden />
      {formatClock((now - new Date(since).getTime()) / 1000)}
    </span>
  );
}

function Agenda({ items }: { items: string[] }) {
  const [list, setList] = useState(items.map((text) => ({ text, done: false })));
  const [draft, setDraft] = useState("");
  return (
    <Card>
      <SectionTitle title="Agenda" description="What you plan to cover. Tick items off as you go." />
      <div className="px-5 pb-5">
        {list.length === 0 && <p className="mb-3 text-sm text-muted-foreground">No agenda yet. Add the first item below.</p>}
        <ul className="space-y-1">
          {list.map((item, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-accent/60">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => setList((l) => l.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
                  className="peer sr-only"
                />
                <span className="flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                  {item.done && <Check className="size-3.5 text-primary-foreground" aria-hidden />}
                </span>
                <span className={item.done ? "text-sm text-muted-foreground line-through" : "text-sm"}>{item.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            setList((l) => [...l, { text: draft.trim(), done: false }]);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add an agenda item"
            aria-label="Add an agenda item"
            className="h-9 flex-1 rounded-md border bg-surface px-3 text-sm outline-none focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Add item">
            <Plus />
          </Button>
        </form>
      </div>
    </Card>
  );
}

function Notes({ sessionId, initial, readOnly }: { sessionId: string; initial: string; readOnly: boolean }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    if (value === initial) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reflects a pending autosave
    setSaved("saving");
    const t = window.setTimeout(() => {
      updateSessionNotes(sessionId, value);
      setSaved("saved");
    }, 600);
    return () => window.clearTimeout(t);
  }, [value, initial, sessionId]);

  return (
    <Card>
      <SectionTitle
        title="Shared notes"
        description="Both of you can see these notes."
        action={<span className="text-xs text-muted-foreground" aria-live="polite">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved" : ""}</span>}
      />
      <div className="px-5 pb-5">
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={7}
          readOnly={readOnly}
          placeholder="Key ideas, links and homework…"
          aria-label="Shared notes"
          className="font-mono text-[13px] leading-relaxed"
        />
      </div>
    </Card>
  );
}

function FeedbackBox({ title, feedback, empty }: { title: string; feedback?: Feedback; empty: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</p>
      {feedback ? (
        <>
          <Stars value={feedback.rating} className="mt-2" />
          {feedback.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {feedback.tags.map((t) => (
                <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                  {t}
                </span>
              ))}
            </div>
          )}
          {feedback.comment && <p className="mt-2 text-sm">“{feedback.comment}”</p>}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

function RescheduleDialog({ sessionId, current, open, onOpenChange }: { sessionId: string; current: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = new Date(current);
  const [value, setValue] = useState(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Reschedule session</DialogTitle>
          <DialogDescription>Pick a new date and time.</DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const when = new Date(value);
            if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) return setError("Pick a time in the future.");
            rescheduleSession(sessionId, when.toISOString());
            onOpenChange(false);
            toast.success("Session rescheduled", { description: sessionTime(when.toISOString()) });
          }}
        >
          <input
            type="datetime-local"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="New date and time"
            className="h-10 rounded-md border border-input bg-surface px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-ring"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
