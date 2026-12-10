"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { BellRing, Check, Loader2, MessageSquareText, RotateCcw, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { LevelBadge, METHOD_ICON, Rating, SimulatedBadge } from "@/components/demo/bits";
import { RequestDialog } from "@/components/demo/dialogs";
import { findMatches, type MatchResult } from "@/lib/demo/matching";
import { openConversation, pushNotification, useDemo } from "@/lib/demo/store";
import { findTopic } from "@/lib/demo/selectors";
import { TOPIC_CATEGORIES } from "@/lib/demo/seed";
import type { CommunicationMethod, SkillLevel } from "@/lib/demo/types";
import { METHOD_LABEL, SKILL_LABEL, SKILL_LEVELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STEPS = ["Finding people who teach this topic", "Comparing skill levels and languages", "Ranking by rating, availability and response time"];

type Phase = "form" | "searching" | "results" | "queued";

export function MatchView() {
  const state = useDemo();
  const router = useRouter();
  const firstLearn = state.me.learns[0];
  const [topicId, setTopicId] = useState(firstLearn?.topicId ?? state.topics[0]!.id);
  const [level, setLevel] = useState<SkillLevel>(firstLearn?.level ?? "beginner");
  const [method, setMethod] = useState<CommunicationMethod | "any">("any");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [step, setStep] = useState(0);
  const [results, setResults] = useState<MatchResult[]>([]);
  const [requestFor, setRequestFor] = useState<MatchResult | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const topic = findTopic(state, topicId);

  function run() {
    timers.current.forEach((t) => window.clearTimeout(t));
    setPhase("searching");
    setStep(0);
    STEPS.forEach((_, i) => timers.current.push(window.setTimeout(() => setStep(i + 1), 550 * (i + 1))));
    timers.current.push(
      window.setTimeout(() => {
        setResults(findMatches(state.people, state.me, { topicId, level, method, onlineOnly }, state.blocked));
        setPhase("results");
      }, 550 * STEPS.length + 300),
    );
  }

  function joinQueue() {
    setPhase("queued");
    timers.current.push(
      window.setTimeout(() => {
        const found = findMatches(state.people, state.me, { topicId, level }, state.blocked);
        const pick = found.find((m) => !m.person.online) ?? found[0];
        if (!pick) {
          toast("Still no one available", { description: "Try another level or topic." });
          setPhase("results");
          return;
        }
        const res = { ...pick, person: { ...pick.person, online: true, availability: "available" as const } };
        setResults([res, ...found.filter((m) => m.person.id !== pick.person.id)]);
        setPhase("results");
        pushNotification("match", `${pick.person.name} is available for ${topic?.name}`, "A helper from your queue just came online (simulated).", `/u/${pick.person.username}`);
        toast.success(`${pick.person.name} just became available`, { description: `Teaches ${topic?.name} (simulated)` });
      }, 6000),
    );
  }

  const myLearnIds = state.me.learns.map((l) => l.topicId);
  const activeTopics = state.topics.filter((t) => t.active);

  return (
    <div>
      <PageHeader
        title="Smart match"
        description="Tell us what you want to learn. Transparent rules rank the best people to help you right now."
        actions={<SimulatedBadge label="Uses sample members" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_1fr]">
        <Card className="h-fit p-5 lg:sticky lg:top-24">
          <form
            className="grid grid-cols-1 gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              run();
            }}
          >
            <div className="grid grid-cols-1 gap-1.5">
              <Label htmlFor="m-topic">I want to learn</Label>
              <Select
                value={topicId}
                onValueChange={(v) => {
                  setTopicId(v);
                  const mine = state.me.learns.find((l) => l.topicId === v);
                  if (mine) setLevel(mine.level);
                }}
              >
                <SelectTrigger id="m-topic">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {myLearnIds.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Your learning topics</SelectLabel>
                      {activeTopics
                        .filter((t) => myLearnIds.includes(t.id))
                        .map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  )}
                  {TOPIC_CATEGORIES.map((c) => (
                    <SelectGroup key={c}>
                      <SelectLabel>{c}</SelectLabel>
                      {activeTopics
                        .filter((t) => t.category === c && !myLearnIds.includes(t.id))
                        .map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">My current level</legend>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {SKILL_LEVELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLevel(l)}
                    aria-pressed={level === l}
                    className={cn("rounded-md py-1.5 text-xs font-medium transition-colors", level === l ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
                  >
                    {SKILL_LABEL[l]}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Preferred way to meet</legend>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
                {(["any", "chat", "voice", "video"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    aria-pressed={method === m}
                    className={cn("rounded-md py-1.5 text-xs font-medium transition-colors", method === m ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
                  >
                    {m === "any" ? "Any" : METHOD_LABEL[m]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
              <Label htmlFor="m-online" className="text-sm">
                Only people online now
              </Label>
              <Switch id="m-online" checked={onlineOnly} onCheckedChange={setOnlineOnly} />
            </div>

            <Button type="submit" size="lg" disabled={phase === "searching"}>
              {phase === "searching" ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {phase === "results" ? "Search again" : "Find my matches"}
            </Button>
          </form>
        </Card>

        <div className="min-h-[24rem]">
          <AnimatePresence mode="wait">
            {phase === "form" && (
              <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Card className="flex h-full flex-col items-center justify-center p-10 text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <Users className="size-7" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold">How matching works</h2>
                  <ul className="mt-4 grid grid-cols-1 max-w-md gap-2 text-left text-sm text-muted-foreground">
                    {[
                      "Only people who teach your topic at your level or above are considered.",
                      "They are ranked on rating, availability, shared languages, response time and experience.",
                      "Every result shows exactly why it was suggested.",
                    ].map((t) => (
                      <li key={t} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        {t}
                      </li>
                    ))}
                  </ul>
                </Card>
              </motion.div>
            )}

            {phase === "searching" && (
              <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Card className="flex flex-col items-center justify-center p-10">
                  <div className="relative flex size-20 items-center justify-center">
                    <span className="absolute inset-0 animate-ring rounded-full bg-primary/25" />
                    <span className="absolute inset-0 animate-ring rounded-full bg-primary/20 [animation-delay:0.6s]" />
                    <span className="relative flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Sparkles className="size-6" aria-hidden />
                    </span>
                  </div>
                  <p className="mt-6 font-semibold">Matching you for {topic?.name}…</p>
                  <ul className="mt-4 grid grid-cols-1 gap-2 text-sm" aria-live="polite">
                    {STEPS.map((s, i) => (
                      <li key={s} className={cn("flex items-center gap-2 transition-opacity", i < step ? "opacity-100" : i === step ? "opacity-70" : "opacity-30")}>
                        {i < step ? <Check className="size-4 text-success" aria-hidden /> : <Loader2 className={cn("size-4", i === step && "animate-spin")} aria-hidden />}
                        {s}
                      </li>
                    ))}
                  </ul>
                </Card>
              </motion.div>
            )}

            {phase === "queued" && (
              <motion.div key="queue" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Card className="flex flex-col items-center justify-center p-10 text-center">
                  <span className="flex size-14 animate-pulse items-center justify-center rounded-full bg-warning-soft text-warning">
                    <BellRing className="size-6" aria-hidden />
                  </span>
                  <p className="mt-4 font-semibold">You&apos;re in the queue for {topic?.name}</p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">We&apos;ll notify you as soon as a suitable helper comes online. In this demo that takes a few seconds.</p>
                  <Button variant="outline" className="mt-5" onClick={() => setPhase("results")}>
                    Leave queue
                  </Button>
                </Card>
              </motion.div>
            )}

            {phase === "results" && (
              <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                {results.length === 0 ? (
                  <Card className="flex flex-col items-center p-10 text-center">
                    <p className="font-semibold">No one fits right now</p>
                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                      Nobody teaches {topic?.name} at your level{onlineOnly ? " and is online" : ""}. Join the queue and we&apos;ll tell you when someone is available.
                    </p>
                    <div className="mt-5 flex gap-2">
                      <Button onClick={joinQueue}>
                        <BellRing /> Join the queue
                      </Button>
                      <Button variant="outline" onClick={() => setOnlineOnly(false)} disabled={!onlineOnly}>
                        <RotateCcw /> Include offline
                      </Button>
                    </div>
                  </Card>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">{results.length}</span> match{results.length === 1 ? "" : "es"} for {topic?.name} · {SKILL_LABEL[level]}
                    </p>
                    {results.map((m, i) => (
                      <motion.div key={m.person.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                        <MatchCard
                          match={m}
                          best={i === 0}
                          onRequest={() => setRequestFor(m)}
                          onMessage={() => router.push(`/messages/${openConversation(m.person.id)}`)}
                        />
                      </motion.div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-4 text-sm">
                      <p className="text-muted-foreground">Not quite right? Get notified when someone new becomes available.</p>
                      <Button variant="outline" size="sm" onClick={joinQueue}>
                        <BellRing /> Join the queue
                      </Button>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {requestFor && (
        <RequestDialog person={requestFor.person} open={!!requestFor} onOpenChange={(o) => !o && setRequestFor(null)} initialTopicId={topicId} initialLevel={level} />
      )}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-16 shrink-0" role="img" aria-label={`Match score ${score} out of 100`}>
      <svg viewBox="0 0 56 56" className="size-16 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--muted)" strokeWidth="5" />
        <motion.circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums">{score}</span>
    </div>
  );
}

function MatchCard({ match, best, onRequest, onMessage }: { match: MatchResult; best: boolean; onRequest: () => void; onMessage: () => void }) {
  const p = match.person;
  return (
    <Card className={cn("p-5 card-interactive", best && "border-primary/40 ring-1 ring-primary/20")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-1 items-start gap-4">
          <PersonAvatar name={p.name} hue={p.hue} size="lg" status={presenceOf(p)} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/u/${p.username}`} className="font-semibold hover:text-primary">
                {p.name}
              </Link>
              {best && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  <Sparkles className="size-3" aria-hidden /> Best match
                </span>
              )}
              <LevelBadge level={match.helperLevel} />
            </div>
            <p className="text-sm text-muted-foreground">{p.headline}</p>
            <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
              <Rating value={p.rating} count={p.ratingCount} className="text-xs" />
              <span className="flex gap-1">
                {p.methods.map((m) => {
                  const Icon = METHOD_ICON[m];
                  return <Icon key={m} className="size-3.5" aria-label={METHOD_LABEL[m]} />;
                })}
              </span>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
              {match.reasons.map((r) => (
                <li key={r} className="flex items-start gap-1.5 text-muted-foreground">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          <ScoreRing score={match.score} />
          <div className="flex gap-2">
            <Button size="icon-sm" variant="outline" onClick={onMessage} aria-label={`Message ${p.name}`}>
              <MessageSquareText />
            </Button>
            <Button size="sm" onClick={onRequest}>
              Request session
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
