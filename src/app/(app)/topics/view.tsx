"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  Check,
  Code2,
  GraduationCap,
  Languages,
  Megaphone,
  Music,
  Palette,
  Plus,
  Search,
  SearchX,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { AvatarStack } from "@/components/demo/avatar";
import { updateMe, useDemo } from "@/lib/demo/store";
import { TOPIC_CATEGORIES } from "@/lib/demo/seed";
import type { Topic } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  Programming: { icon: Code2, tone: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  "Data & AI": { icon: BarChart3, tone: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
  Design: { icon: Palette, tone: "bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300" },
  Languages: { icon: Languages, tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  Communication: { icon: Megaphone, tone: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300" },
  Academics: { icon: Calculator, tone: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300" },
  Music: { icon: Music, tone: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
};

export function TopicsView() {
  const state = useDemo();
  const [category, setCategory] = useState("All");
  const [q, setQ] = useState("");

  const topics = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.topics.filter(
      (t) => t.active && (category === "All" || t.category === category) && (!needle || `${t.name} ${t.description} ${t.category}`.toLowerCase().includes(needle)),
    );
  }, [state.topics, category, q]);

  return (
    <div>
      <PageHeader title="Topics" description="Pick what you want to learn and what you can teach. Your choices drive your matches." />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search topics"
            aria-label="Search topics"
            className="h-9 w-full rounded-lg border bg-surface pr-3 pl-9 text-sm shadow-card outline-none placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
          />
        </div>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 scrollbar-thin sm:mx-0 sm:px-0" role="tablist" aria-label="Categories">
          {["All", ...TOPIC_CATEGORIES].map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                category === c ? "border-foreground bg-foreground text-background" : "bg-surface hover:bg-accent",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {topics.length === 0 ? (
        <EmptyState icon={SearchX} title="No topics found" description="Try another search or category." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {topics.map((t) => (
            <TopicCard key={t.id} topic={t} />
          ))}
        </div>
      )}
    </div>
  );
}

function TopicCard({ topic }: { topic: Topic }) {
  const state = useDemo();
  const learning = state.me.learns.some((l) => l.topicId === topic.id);
  const teaching = state.me.teaches.some((l) => l.topicId === topic.id);
  const helpers = state.people.filter((p) => p.status === "active" && p.teaches.some((x) => x.topicId === topic.id));
  const { icon: Icon, tone } = CATEGORY_ICON[topic.category] ?? { icon: BookOpen, tone: "bg-muted text-muted-foreground" };

  function toggle(kind: "learn" | "teach") {
    if (kind === "learn") {
      updateMe({ learns: learning ? state.me.learns.filter((l) => l.topicId !== topic.id) : [...state.me.learns, { topicId: topic.id, level: "beginner" }] });
      toast.success(learning ? `Removed ${topic.name} from learning` : `Added ${topic.name} to learning`, { description: learning ? undefined : "Set your level on your profile." });
    } else {
      updateMe({ teaches: teaching ? state.me.teaches.filter((l) => l.topicId !== topic.id) : [...state.me.teaches, { topicId: topic.id, level: "intermediate" }] });
      toast.success(teaching ? `You no longer teach ${topic.name}` : `You now teach ${topic.name}`);
    }
  }

  return (
    <article className="flex flex-col rounded-xl border bg-surface p-5 shadow-card card-interactive">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tone)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{topic.name}</h2>
          <p className="text-xs text-muted-foreground">{topic.category}</p>
        </div>
        {(learning || teaching) && (
          <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success-soft-foreground">{learning && teaching ? "Learning & teaching" : learning ? "Learning" : "Teaching"}</span>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{topic.description}</p>
      <div className="mt-4 flex items-center justify-between">
        <AvatarStack people={helpers} max={4} />
        <p className="text-right text-xs text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">{topic.learners + (learning ? 1 : 0)}</span> learners ·{" "}
          <span className="font-semibold text-foreground tabular-nums">{topic.helpers + (teaching ? 1 : 0)}</span> helpers
        </p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Button size="sm" variant={learning ? "soft" : "outline"} onClick={() => toggle("learn")} aria-pressed={learning}>
          {learning ? <Check /> : <GraduationCap />} {learning ? "Learning" : "Learn"}
        </Button>
        <Button size="sm" variant={teaching ? "soft" : "outline"} onClick={() => toggle("teach")} aria-pressed={teaching}>
          {teaching ? <Check /> : <Plus />} {teaching ? "Teaching" : "Teach"}
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto" asChild>
          <Link href={`/discover?topic=${topic.slug}`}>
            Helpers <ArrowRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
