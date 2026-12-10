"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, Check, Flag, Send, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PersonAvatar } from "@/components/demo/avatar";
import { METHOD_ICON, SimulatedBadge } from "@/components/demo/bits";
import { blockPerson, reportPerson, sendRequest, submitFeedback, unblockPerson, useDemo } from "@/lib/demo/store";
import { findTopic } from "@/lib/demo/selectors";
import type { Person } from "@/lib/demo/types";
import { METHOD_LABEL, REPORT_REASONS, SKILL_LABEL, SKILL_LEVELS, type CommunicationMethod, type SkillLevel } from "@/lib/constants";
import { cn } from "@/lib/utils";

function defaultSlot() {
  const d = new Date(Date.now() + 86_400_000);
  d.setHours(18, 0, 0, 0);
  return toLocalInput(d);
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ------------------------------------------------------------------ */
/* Send a learning request                                             */
/* ------------------------------------------------------------------ */

export function RequestDialog({
  person,
  open,
  onOpenChange,
  initialTopicId,
  initialLevel,
}: {
  person: Person;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTopicId?: string;
  initialLevel?: SkillLevel;
}) {
  const state = useDemo();
  const router = useRouter();
  const teachable = person.teaches.map((t) => ({ ...t, topic: findTopic(state, t.topicId) })).filter((t) => t.topic?.active);
  const myLevelFor = (topicId: string) => state.me.learns.find((l) => l.topicId === topicId)?.level ?? "beginner";
  const startTopic = teachable.find((t) => t.topicId === initialTopicId)?.topicId ?? teachable[0]?.topicId ?? "";

  const [topicId, setTopicId] = useState(startTopic);
  const [level, setLevel] = useState<SkillLevel>(initialLevel ?? myLevelFor(startTopic));
  const [method, setMethod] = useState<CommunicationMethod>(person.methods.includes("video") ? "video" : person.methods[0]!);
  const [when, setWhen] = useState(defaultSlot);
  const [duration, setDuration] = useState("45");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const date = new Date(when);
    if (!topicId) return setError("Choose a topic.");
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() - 60_000) return setError("Pick a time in the future.");
    if (message.trim().length < 10) return setError("Add a short message (at least 10 characters) so they know what you need.");
    sendRequest({ partnerId: person.id, topicId, level, method, proposedAt: date.toISOString(), durationMins: Number(duration), message: message.trim() });
    onOpenChange(false);
    toast.success(`Request sent to ${person.name.split(" ")[0]}`, {
      description: "In this demo they reply within a few seconds.",
      action: { label: "View", onClick: () => router.push("/requests?tab=sent") },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <PersonAvatar name={person.name} hue={person.hue} />
            <div>
              <DialogTitle>Request a session</DialogTitle>
              <DialogDescription>with {person.name}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {teachable.length === 0 ? (
          <p className="text-sm text-muted-foreground">{person.name} isn&apos;t teaching any active topics right now.</p>
        ) : (
          <form onSubmit={submit} className="grid grid-cols-1 gap-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid grid-cols-1 gap-1.5">
                <Label htmlFor="req-topic">Topic</Label>
                <Select
                  value={topicId}
                  onValueChange={(v) => {
                    setTopicId(v);
                    setLevel(myLevelFor(v));
                  }}
                >
                  <SelectTrigger id="req-topic">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {teachable.map((t) => (
                      <SelectItem key={t.topicId} value={t.topicId}>
                        {t.topic!.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <Label htmlFor="req-level">Your level</Label>
                <Select value={level} onValueChange={(v) => setLevel(v as SkillLevel)}>
                  <SelectTrigger id="req-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SKILL_LEVELS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {SKILL_LABEL[l]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <fieldset className="grid grid-cols-1 gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">How do you want to meet?</legend>
              <div className="grid grid-cols-3 gap-2">
                {(["chat", "voice", "video"] as const).map((m) => {
                  const Icon = METHOD_ICON[m];
                  const supported = person.methods.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={!supported}
                      onClick={() => setMethod(m)}
                      aria-pressed={method === m}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                        method === m ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-accent",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      {METHOD_LABEL[m]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_9rem]">
              <div className="grid grid-cols-1 gap-1.5">
                <Label htmlFor="req-when">Date and time</Label>
                <input
                  id="req-when"
                  type="datetime-local"
                  value={when}
                  min={toLocalInput(new Date())}
                  onChange={(e) => setWhen(e.target.value)}
                  className="h-9 rounded-md border border-input bg-surface px-3 text-sm shadow-xs outline-none focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <Label htmlFor="req-duration">Duration</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger id="req-duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["30", "45", "60", "90"].map((d) => (
                      <SelectItem key={d} value={d}>
                        {d} min
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <Label htmlFor="req-message">Message</Label>
              <Textarea
                id="req-message"
                rows={3}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Hi ${person.name.split(" ")[0]}! I'd like help with…`}
              />
              <p className="text-right text-xs text-muted-foreground tabular-nums">{message.length}/500</p>
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <DialogFooter className="items-center sm:justify-between">
              <SimulatedBadge label="Reply is simulated" />
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Send /> Send request
                </Button>
              </div>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

const FEEDBACK_TAGS = ["Clear explanations", "Patient", "Well prepared", "Actionable feedback", "Fun", "On time"];

export function FeedbackDialog({
  sessionId,
  partnerName,
  open,
  onOpenChange,
}: {
  sessionId: string;
  partnerName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return;
    submitFeedback(sessionId, { rating, tags, comment: comment.trim() });
    onOpenChange(false);
    toast.success("Thanks for your feedback!");
  }

  const labels = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>How was your session?</DialogTitle>
          <DialogDescription>Your feedback helps {partnerName.split(" ")[0]} and other learners.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-5">
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={rating === i}
                  aria-label={`${i} star${i > 1 ? "s" : ""}`}
                  onMouseEnter={() => setHover(i)}
                  onClick={() => setRating(i)}
                  className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Star className={cn("size-8 transition-colors", i <= (hover || rating) ? "fill-warning text-warning" : "text-muted-foreground/40")} />
                </button>
              ))}
            </div>
            <p className="h-5 text-sm font-medium text-muted-foreground">{labels[hover || rating]}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {FEEDBACK_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTags((x) => (on ? x.filter((y) => y !== t) : [...x, t]))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-accent",
                  )}
                >
                  {on && <Check className="size-3" aria-hidden />}
                  {t}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="fb-comment">Comment (optional)</Label>
            <Textarea id="fb-comment" rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well? What could be better?" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Later
            </Button>
            <Button type="submit" disabled={!rating}>
              Submit feedback
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Report and block                                                    */
/* ------------------------------------------------------------------ */

export function ReportDialog({ person, open, onOpenChange }: { person: Person; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    reportPerson(person.id, reason, details.trim());
    onOpenChange(false);
    setReason("");
    setDetails("");
    toast.success("Report submitted", { description: "Administrators can see it under Administration → Reports." });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Report {person.name}</DialogTitle>
          <DialogDescription>Reports are private. Only administrators can see who reported whom.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="rep-reason">Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="rep-reason">
                <SelectValue placeholder="Choose a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="rep-details">What happened?</Label>
            <Textarea id="rep-details" rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={!reason}>
              <Flag /> Submit report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BlockDialog({ person, open, onOpenChange }: { person: Person; open: boolean; onOpenChange: (open: boolean) => void }) {
  const state = useDemo();
  const blocked = state.blocked.includes(person.id);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{blocked ? `Unblock ${person.name}?` : `Block ${person.name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {blocked
              ? "They will be able to find you, message you and send requests again."
              : "They won't be able to message you or send requests, and their pending requests are cancelled. They aren't told that you blocked them."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={blocked ? undefined : "bg-destructive text-destructive-foreground hover:bg-destructive/90"}
            onClick={() => {
              if (blocked) unblockPerson(person.id);
              else blockPerson(person.id);
              toast.success(blocked ? `${person.name} unblocked` : `${person.name} blocked`);
            }}
          >
            <Ban /> {blocked ? "Unblock" : "Block"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
