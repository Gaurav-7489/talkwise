"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, MapPin, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { METHOD_ICON, Rating } from "@/components/demo/bits";
import { RequestDialog } from "@/components/demo/dialogs";
import { openConversation, toggleSaved, useDemo } from "@/lib/demo/store";
import { findTopic } from "@/lib/demo/selectors";
import type { Person } from "@/lib/demo/types";
import { METHOD_LABEL, SKILL_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function PersonCard({
  person,
  highlightTopicId,
  score,
  className,
}: {
  person: Person;
  highlightTopicId?: string;
  score?: number;
  className?: string;
}) {
  const state = useDemo();
  const router = useRouter();
  const [requestOpen, setRequestOpen] = useState(false);
  const saved = state.saved.includes(person.id);
  const teaches = [...person.teaches].sort((a, b) => (a.topicId === highlightTopicId ? -1 : b.topicId === highlightTopicId ? 1 : 0));

  return (
    <article className={cn("group flex flex-col rounded-xl border bg-surface p-4 shadow-card card-interactive", className)}>
      <div className="flex items-start gap-3">
        <Link href={`/u/${person.username}`} className="shrink-0" tabIndex={-1} aria-hidden>
          <PersonAvatar name={person.name} hue={person.hue} size="lg" status={presenceOf(person)} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/u/${person.username}`} className="min-w-0 leading-snug font-semibold break-words hover:text-primary">
              {person.name}
            </Link>
            <button
              type="button"
              onClick={() => toggleSaved(person.id)}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${person.name} from saved` : `Save ${person.name}`}
              className={cn("-m-1 rounded-md p-1 transition-colors hover:bg-accent", saved ? "text-primary" : "text-muted-foreground")}
            >
              <Bookmark className={cn("size-4", saved && "fill-current")} />
            </button>
          </div>
          <p className="truncate text-sm text-muted-foreground">{person.headline}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <Rating value={person.rating} count={person.ratingCount} className="text-xs" />
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden />
              {person.location.split(",")[0]}
            </span>
          </div>
        </div>
      </div>

      {score !== undefined && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-muted-foreground">Match score</span>
            <span className="font-semibold tabular-nums">{score}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${score}%` }} />
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {teaches.slice(0, 3).map((t) => {
          const topic = findTopic(state, t.topicId);
          if (!topic) return null;
          return (
            <span
              key={t.topicId}
              className={cn(
                "rounded-full border px-2 py-0.5 text-xs font-medium",
                t.topicId === highlightTopicId ? "border-primary/30 bg-primary-soft text-primary-soft-foreground" : "bg-muted/60",
              )}
            >
              {topic.name} <span className="opacity-60">· {SKILL_LABEL[t.level]}</span>
            </span>
          );
        })}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div className="flex gap-1.5 text-muted-foreground" aria-label={`Meets over ${person.methods.map((m) => METHOD_LABEL[m]).join(", ")}`}>
          {person.methods.map((m) => {
            const Icon = METHOD_ICON[m];
            return <Icon key={m} className="size-4" aria-hidden />;
          })}
        </div>
        <div className="flex gap-1.5">
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={`Message ${person.name}`}
            onClick={() => router.push(`/messages/${openConversation(person.id)}`)}
          >
            <MessageSquareText />
          </Button>
          <Button size="sm" onClick={() => setRequestOpen(true)}>
            Request
          </Button>
        </div>
      </div>
      {requestOpen && <RequestDialog person={person} open={requestOpen} onOpenChange={setRequestOpen} initialTopicId={highlightTopicId} />}
    </article>
  );
}
