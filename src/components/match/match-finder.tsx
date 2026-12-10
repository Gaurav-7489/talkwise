"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Info, Loader2, LogOut, Search, Sparkles, UserRoundSearch } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { matchCriteriaSchema, type MatchCriteriaInput } from "@/lib/validation";
import { LANGUAGES, METHOD_LABEL, METHODS, SKILL_LABEL, SKILL_LEVELS, type SkillLevel } from "@/lib/constants";
import { useLive } from "@/components/providers/live-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UserAvatar } from "@/components/shared/user-avatar";
import { RatingBadge } from "@/components/shared/rating";
import { LocalTime } from "@/components/shared/local-time";
import { RequestSessionDialog } from "@/components/requests/request-session-dialog";

type Match = {
  helper_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  skill_level: string;
  availability: string;
  is_online: boolean;
  rating_avg: number | null;
  rating_count: number;
  helped_sessions_count: number;
  languages: string[];
  score: number;
  breakdown: Record<string, number>;
};

type QueueEntry = {
  id: string;
  topic_id: string;
  status: string;
  preferences: { skill_level?: string; language?: string; communication_method?: string; timing?: string };
  created_at: string;
  matched_at: string | null;
  topic: { name: string } | null;
  matched_helper: { display_name: string; username: string } | null;
};

const NO_LANG = "none";

export function MatchFinder({
  userId,
  topics,
  learning,
  languages,
  initialTopicId,
  initialQueueId,
}: {
  userId: string;
  topics: { id: string; name: string; category: string }[];
  learning: { topic_id: string; skill_level: string }[];
  languages: string[];
  initialTopicId?: string;
  initialQueueId?: string;
}) {
  const supabase = getSupabaseBrowserClient();
  const { version } = useLive();
  const [results, setResults] = useState<Match[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [joining, setJoining] = useState(false);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [lastCriteria, setLastCriteria] = useState<MatchCriteriaInput | null>(null);

  const defaultTopic = initialTopicId ?? learning[0]?.topic_id ?? "";
  const form = useForm<MatchCriteriaInput>({
    resolver: zodResolver(matchCriteriaSchema),
    defaultValues: {
      topic_id: defaultTopic,
      skill_level: (learning.find((l) => l.topic_id === defaultTopic)?.skill_level as SkillLevel) ?? "beginner",
      language: languages[0] ?? "",
      communication_method: "chat",
      timing: "immediate",
    },
  });

  const loadQueue = useCallback(async () => {
    const { data } = await supabase
      .from("matching_queue")
      .select(
        "id, topic_id, status, preferences, created_at, matched_at, topic:topics(name), matched_helper:profiles!matching_queue_matched_helper_id_fkey(display_name, username)",
      )
      .eq("user_id", userId)
      .in("status", ["waiting", "matched"])
      .order("created_at", { ascending: false });
    setQueue((data ?? []) as unknown as QueueEntry[]);
  }, [supabase, userId]);

  const search = useCallback(
    async (values: MatchCriteriaInput) => {
      setSearching(true);
      setLastCriteria(values);
      const { data, error } = await supabase.rpc("find_matches", {
        p_topic_id: values.topic_id,
        p_skill_level: values.skill_level,
        p_language: values.language || undefined,
        p_method: values.communication_method,
        p_immediate: values.timing === "immediate",
        p_limit: 10,
      });
      setSearching(false);
      if (error) {
        toast.error(friendlyError(error));
        return;
      }
      setResults((data ?? []).map((m) => ({ ...m, rating_avg: m.rating_avg === null ? null : Number(m.rating_avg) })) as Match[]);
    },
    [supabase],
  );

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the server on mount and on realtime updates
  useEffect(() => void loadQueue(), [loadQueue, version]);

  // Opened from a "match available" notification: re-run that queue entry's search.
  useEffect(() => {
    if (!initialQueueId) return;
    (async () => {
      const { data } = await supabase.from("matching_queue").select("topic_id, preferences").eq("id", initialQueueId).maybeSingle();
      if (!data) return;
      const p = data.preferences as QueueEntry["preferences"];
      const values: MatchCriteriaInput = {
        topic_id: data.topic_id,
        skill_level: (p.skill_level as SkillLevel) ?? "beginner",
        language: p.language ?? "",
        communication_method: (p.communication_method as MatchCriteriaInput["communication_method"]) ?? "chat",
        timing: p.timing === "scheduled" ? "scheduled" : "immediate",
      };
      form.reset(values);
      await search(values);
    })();
  }, [initialQueueId, supabase, form, search]);

  async function joinQueue() {
    const values = lastCriteria ?? form.getValues();
    setJoining(true);
    const { error } = await supabase.rpc("join_matching_queue", {
      p_topic_id: values.topic_id,
      p_skill_level: values.skill_level,
      p_language: values.language || undefined,
      p_method: values.communication_method,
      p_timing: values.timing,
    });
    setJoining(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("You joined the queue. We will notify you when a helper is available.");
    void loadQueue();
  }

  async function leaveQueue(id: string) {
    const { error } = await supabase.rpc("leave_matching_queue", { p_queue_id: id });
    if (error) return toast.error(friendlyError(error));
    toast.success("You left the queue");
    void loadQueue();
  }

  const errors = form.formState.errors;
  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? "";

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>What do you need?</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(search)} className="grid gap-4" noValidate>
              <Field label="Topic" htmlFor="m-topic" error={errors.topic_id?.message}>
                <Controller
                  control={form.control}
                  name="topic_id"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        const lvl = learning.find((l) => l.topic_id === v)?.skill_level;
                        if (lvl) form.setValue("skill_level", lvl as SkillLevel);
                      }}
                    >
                      <SelectTrigger id="m-topic">
                        <SelectValue placeholder="Choose a topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {topics.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field label="Your current level" htmlFor="m-level">
                <Controller
                  control={form.control}
                  name="skill_level"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="m-level">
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
                  )}
                />
              </Field>
              <Field label="Preferred language" htmlFor="m-lang">
                <Controller
                  control={form.control}
                  name="language"
                  render={({ field }) => (
                    <Select value={field.value || NO_LANG} onValueChange={(v) => field.onChange(v === NO_LANG ? "" : v)}>
                      <SelectTrigger id="m-lang">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_LANG}>No preference</SelectItem>
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l} value={l}>
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field label="Communication" htmlFor="m-method">
                <Controller
                  control={form.control}
                  name="communication_method"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="m-method">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {METHODS.map((m) => (
                          <SelectItem key={m} value={m}>
                            {METHOD_LABEL[m]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field label="When" htmlFor="m-timing">
                <Controller
                  control={form.control}
                  name="timing"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="m-timing">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">Now (available helpers only)</SelectItem>
                        <SelectItem value="scheduled">Later (scheduled session)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Button type="submit" disabled={searching}>
                {searching ? <Loader2 className="animate-spin" /> : <Search />} Find helpers
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your queue</CardTitle>
            <CardDescription>We notify you when a matching helper becomes available.</CardDescription>
          </CardHeader>
          <CardContent>
            {queue.length === 0 ? (
              <p className="text-sm text-muted-foreground">You are not waiting for any topic.</p>
            ) : (
              <ul className="space-y-3">
                {queue.map((q) => (
                  <li key={q.id} className="rounded-md border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{q.topic?.name}</p>
                      <Badge variant={q.status === "matched" ? "success" : "secondary"}>{q.status === "matched" ? "Match found" : "Waiting"}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Joined <LocalTime iso={q.created_at} mode="relative" />
                      {q.matched_helper && ` · ${q.matched_helper.display_name} is available`}
                    </p>
                    <div className="mt-2 flex gap-2">
                      {q.status === "matched" && (
                        <Button size="sm" variant="soft" asChild>
                          <Link href={`/match?queue=${q.id}`}>See matches</Link>
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => leaveQueue(q.id)}>
                        <LogOut /> Leave
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <section aria-live="polite" aria-label="Match results">
        {results === null ? (
          <div className="flex h-full min-h-72 flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
            <Sparkles className="size-8 text-muted-foreground" aria-hidden />
            <h2 className="mt-3 font-medium">Find your best match</h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Choose a topic and preferences. Every result shows exactly how its score was calculated.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="space-y-4">
            <Alert variant="info">
              <UserRoundSearch />
              <AlertTitle>No suitable helper right now</AlertTitle>
              <AlertDescription>
                Nobody who teaches {lastCriteria ? topicName(lastCriteria.topic_id) : "this topic"} fits these preferences
                {lastCriteria?.timing === "immediate" ? " and is available at the moment" : ""}. Join the queue and we will
                notify you as soon as an eligible helper becomes available.
              </AlertDescription>
            </Alert>
            <Button onClick={joinQueue} disabled={joining}>
              {joining ? <Loader2 className="animate-spin" /> : <Clock />} Join the waiting queue
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {results.length} {results.length === 1 ? "helper" : "helpers"} ranked for {lastCriteria && topicName(lastCriteria.topic_id)}
              </p>
              <Button variant="outline" size="sm" onClick={joinQueue} disabled={joining}>
                <Clock /> Join queue instead
              </Button>
            </div>
            <ol className="space-y-3">
              {results.map((m, i) => (
                <li key={m.helper_id} className="rounded-lg border bg-surface p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="flex flex-1 items-start gap-3">
                      <span className="w-5 pt-2 text-sm font-medium text-muted-foreground tabular-nums">{i + 1}</span>
                      <UserAvatar name={m.display_name} src={m.avatar_url} className="size-11" online={m.is_online} />
                      <div className="min-w-0">
                        <Link href={`/u/${m.username}`} className="font-semibold hover:underline">
                          {m.display_name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {SKILL_LABEL[m.skill_level as SkillLevel]} · {m.availability === "available" ? "Available" : "Not available now"}
                          {m.languages.length > 0 && ` · ${m.languages.slice(0, 3).join(", ")}`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <RatingBadge avg={m.rating_avg} count={m.rating_count} />
                          <span className="text-xs text-muted-foreground">{m.helped_sessions_count} sessions helped</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex cursor-help items-center gap-1.5 rounded-md bg-primary-soft px-2.5 py-1 text-sm font-semibold text-primary-soft-foreground tabular-nums">
                            {m.score}
                            <span className="text-xs font-normal">/ 100</span>
                            <Info className="size-3.5" aria-hidden />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>Match score — see breakdown below</TooltipContent>
                      </Tooltip>
                      <RequestSessionDialog
                        helper={{ id: m.helper_id, display_name: m.display_name }}
                        topics={
                          lastCriteria
                            ? [{ topic_id: lastCriteria.topic_id, name: topicName(lastCriteria.topic_id), skill_level: m.skill_level }]
                            : []
                        }
                        defaultTopicId={lastCriteria?.topic_id}
                        defaultMethod={lastCriteria?.communication_method}
                        helperAvailable={m.availability === "available"}
                      />
                    </div>
                  </div>
                  <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                    {Object.entries(m.breakdown).map(([k, v]) => (
                      <div key={k} className="flex gap-1">
                        <dt className="capitalize">{k}</dt>
                        <dd className={v < 0 ? "text-destructive" : "text-foreground"}>{v > 0 ? `+${v}` : v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
