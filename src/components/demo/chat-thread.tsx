"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format, isSameDay, isToday, isYesterday } from "date-fns";
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Clock3,
  Flag,
  MoreVertical,
  Phone,
  PhoneCall,
  Pin,
  PinOff,
  SendHorizontal,
  UserRound,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { SimulatedBadge } from "@/components/demo/bits";
import { BlockDialog, ReportDialog } from "@/components/demo/dialogs";
import { sendMessage, setActiveConversation, startCall, togglePinned, useDemo, useEphemeral } from "@/lib/demo/store";
import { findPerson } from "@/lib/demo/selectors";
import type { Message } from "@/lib/demo/types";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUICK_REPLIES = ["👋 Hi!", "Can we schedule a session?", "Thanks so much!", "Could you explain that again?"];

export function ChatThread({ conversationId }: { conversationId: string }) {
  const state = useDemo();
  const { typing } = useEphemeral();
  const conversation = state.conversations.find((c) => c.id === conversationId);
  const partner = conversation ? findPerson(state, conversation.partnerId) : undefined;
  const [draft, setDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isTyping = !!typing[conversationId];
  const count = conversation?.messages.length ?? 0;

  useEffect(() => {
    setActiveConversation(conversationId);
    return () => setActiveConversation(null);
  }, [conversationId]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: count > 0 ? "smooth" : "auto" });
  }, [count, isTyping]);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft]);

  if (!conversation || !partner) return null;
  const blocked = state.blocked.includes(partner.id);
  const presence = presenceOf(partner);

  function send(text: string) {
    if (!text.trim() || blocked) return;
    sendMessage(conversationId, text);
    setDraft("");
    inputRef.current?.focus();
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <header className="flex items-center gap-3 border-b px-3 py-2.5 sm:px-4">
        <Button asChild variant="ghost" size="icon-sm" className="lg:hidden">
          <Link href="/messages" aria-label="Back to conversations">
            <ArrowLeft />
          </Link>
        </Button>
        <Link href={`/u/${partner.username}`} className="flex min-w-0 flex-1 items-center gap-3">
          <PersonAvatar name={partner.name} hue={partner.hue} size="md" status={presence} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{partner.name}</p>
            <p className={cn("truncate text-xs", isTyping ? "text-primary" : "text-muted-foreground")}>
              {isTyping ? "typing…" : presence === "online" ? "Online" : presence === "busy" ? "Busy" : `Usually replies within ${partner.responseMins < 60 ? `${partner.responseMins} min` : `${Math.round(partner.responseMins / 60)} h`}`}
            </p>
          </div>
        </Link>
        <Button variant="ghost" size="icon" aria-label={`Voice call ${partner.name}`} onClick={() => startCall(partner.id, "voice")} disabled={blocked}>
          <Phone />
        </Button>
        <Button variant="ghost" size="icon" aria-label={`Video call ${partner.name}`} onClick={() => startCall(partner.id, "video")} disabled={blocked}>
          <Video />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Conversation options">
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/u/${partner.username}`}>
                <UserRound /> View profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => togglePinned(conversationId)}>
              {conversation.pinned ? <PinOff /> : <Pin />} {conversation.pinned ? "Unpin" : "Pin conversation"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setReportOpen(true)}>
              <Flag /> Report
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => setBlockOpen(true)}>
              <Ban /> {blocked ? "Unblock" : "Block"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto bg-background/60 px-3 py-4 scrollbar-thin sm:px-6" aria-live="polite" aria-label="Messages">
        <div className="mx-auto flex max-w-2xl flex-col">
          <div className="mb-4 flex justify-center">
            <SimulatedBadge label={`Replies from ${partner.name.split(" ")[0]} are simulated`} />
          </div>
          {conversation.messages.length === 0 && (
            <div className="my-10 flex flex-col items-center text-center">
              <PersonAvatar name={partner.name} hue={partner.hue} size="xl" />
              <p className="mt-3 font-semibold">Say hello to {partner.name.split(" ")[0]}</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">{partner.headline}</p>
            </div>
          )}
          {conversation.messages.map((m, i) => {
            const prev = conversation.messages[i - 1];
            const nextMsg = conversation.messages[i + 1];
            const newDay = !prev || !isSameDay(new Date(prev.at), new Date(m.at));
            const groupedWithNext = nextMsg && nextMsg.from === m.from && nextMsg.kind !== "system" && nextMsg.kind !== "call" && new Date(nextMsg.at).getTime() - new Date(m.at).getTime() < 5 * 60_000;
            return (
              <Fragment key={m.id}>
                {newDay && <DaySeparator iso={m.at} />}
                <Bubble message={m} partnerName={partner.name} partnerHue={partner.hue} tail={!groupedWithNext} />
              </Fragment>
            );
          })}
          <AnimatePresence>
            {isTyping && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-end gap-2">
                <PersonAvatar name={partner.name} hue={partner.hue} size="xs" />
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border bg-surface px-3.5 py-3" aria-label={`${partner.name} is typing`}>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-1.5 animate-typing rounded-full bg-muted-foreground" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {blocked ? (
        <div className="border-t px-4 py-4 text-center text-sm text-muted-foreground">
          You blocked {partner.name}.{" "}
          <button className="font-medium text-primary hover:underline" onClick={() => setBlockOpen(true)}>
            Unblock
          </button>{" "}
          to send messages.
        </div>
      ) : (
        <div className="border-t bg-surface px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
          <div className="mx-auto max-w-2xl">
            <div className="mb-2 flex gap-1.5 overflow-x-auto scrollbar-thin">
              {QUICK_REPLIES.map((q) => (
                <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary-soft-foreground">
                  {q}
                </button>
              ))}
            </div>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
            >
              <label htmlFor="composer" className="sr-only">
                Message {partner.name}
              </label>
              <textarea
                id="composer"
                ref={inputRef}
                rows={1}
                value={draft}
                maxLength={4000}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
                placeholder={`Message ${partner.name.split(" ")[0]}…`}
                className="max-h-36 min-h-10 flex-1 resize-none rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
              />
              <Button type="submit" size="icon" className="size-10 rounded-xl" disabled={!draft.trim()} aria-label="Send message">
                <SendHorizontal />
              </Button>
            </form>
            <p className="mt-1.5 hidden text-[11px] text-muted-foreground sm:block">Enter to send · Shift + Enter for a new line</p>
          </div>
        </div>
      )}

      <ReportDialog person={partner} open={reportOpen} onOpenChange={setReportOpen} />
      <BlockDialog person={partner} open={blockOpen} onOpenChange={setBlockOpen} />
    </div>
  );
}

function DaySeparator({ iso }: { iso: string }) {
  const d = new Date(iso);
  const label = isToday(d) ? "Today" : isYesterday(d) ? "Yesterday" : format(d, "EEEE, d MMMM");
  return (
    <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {label}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function Bubble({ message: m, partnerName, partnerHue, tail }: { message: Message; partnerName: string; partnerHue: number; tail: boolean }) {
  if (m.kind === "system" || m.kind === "call") {
    return (
      <div className="my-2 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border bg-surface px-3 py-1 text-xs text-muted-foreground">
          {m.kind === "call" && <PhoneCall className="size-3.5" aria-hidden />}
          {m.body} · {format(new Date(m.at), "p")}
        </span>
      </div>
    );
  }
  const mine = m.from === "me";
  return (
    <motion.div
      initial={mine ? { opacity: 0, y: 8, scale: 0.98 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", tail ? "mb-2.5" : "mb-0.5")}
    >
      {!mine && (tail ? <PersonAvatar name={partnerName} hue={partnerHue} size="xs" /> : <span className="w-6 shrink-0" />)}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap shadow-xs sm:max-w-[70%]",
          mine ? "bg-primary text-primary-foreground" : "border bg-surface",
          tail && (mine ? "rounded-br-md" : "rounded-bl-md"),
        )}
      >
        {m.body}
        <span className={cn("mt-0.5 flex items-center justify-end gap-1 text-[10px]", mine ? "text-primary-foreground/75" : "text-muted-foreground")}>
          <time dateTime={m.at} title={relativeTime(m.at)}>
            {format(new Date(m.at), "p")}
          </time>
          {mine && <StatusIcon status={m.status} />}
        </span>
      </div>
    </motion.div>
  );
}

function StatusIcon({ status }: { status: Message["status"] }) {
  if (status === "sending") return <Clock3 className="size-3" aria-label="Sending" />;
  if (status === "sent") return <Check className="size-3" aria-label="Sent" />;
  if (status === "delivered") return <CheckCheck className="size-3" aria-label="Delivered" />;
  return <CheckCheck className="size-3 text-sky-200" aria-label="Seen" />;
}
