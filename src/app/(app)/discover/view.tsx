"use client";

import { useMemo, useState } from "react";
import { Bookmark, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PersonCard } from "@/components/demo/person-card";
import { useDemo } from "@/lib/demo/store";
import { TOPIC_CATEGORIES } from "@/lib/demo/seed";
import { METHOD_LABEL, METHODS, SKILL_LABEL, SKILL_LEVELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Sort = "best" | "rating" | "sessions";

export function DiscoverView({ initialQuery = "", initialTopic = "" }: { initialQuery?: string; initialTopic?: string }) {
  const state = useDemo();
  const topicFromSlug = state.topics.find((t) => t.slug === initialTopic)?.id ?? "all";
  const [q, setQ] = useState(initialQuery);
  const [topic, setTopic] = useState(topicFromSlug);
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [method, setMethod] = useState("all");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("best");
  const [showFilters, setShowFilters] = useState(false);

  const topicsById = useMemo(() => new Map(state.topics.map((t) => [t.id, t])), [state.topics]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const levelRank = { beginner: 1, intermediate: 2, advanced: 3 } as const;
    const list = state.people.filter((p) => {
      if (p.status !== "active" || state.blocked.includes(p.id)) return false;
      if (onlineOnly && !p.online) return false;
      if (savedOnly && !state.saved.includes(p.id)) return false;
      if (method !== "all" && !p.methods.includes(method as (typeof METHODS)[number])) return false;
      const teaches = p.teaches.filter((t) => topicsById.get(t.topicId)?.active);
      if (topic !== "all" && !teaches.some((t) => t.topicId === topic)) return false;
      if (category !== "all" && !teaches.some((t) => topicsById.get(t.topicId)?.category === category)) return false;
      if (level !== "all") {
        const relevant = topic !== "all" ? teaches.filter((t) => t.topicId === topic) : teaches;
        if (!relevant.some((t) => levelRank[t.level] >= levelRank[level as keyof typeof levelRank])) return false;
      }
      if (needle) {
        const hay = [p.name, p.username, p.headline, p.location, ...p.languages, ...teaches.map((t) => topicsById.get(t.topicId)?.name ?? "")].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const score = (p: (typeof list)[number]) => (p.online ? 2 : 0) + (p.availability === "available" ? 1 : 0) + p.rating;
    return list.sort((a, b) => (sort === "rating" ? b.rating - a.rating : sort === "sessions" ? b.sessionsHelped - a.sessionsHelped : score(b) - score(a)));
  }, [state, q, topic, category, level, method, onlineOnly, savedOnly, sort, topicsById]);

  const activeFilters = [topic !== "all", category !== "all", level !== "all", method !== "all", onlineOnly, savedOnly, q.trim() !== ""].filter(Boolean).length;

  function clearAll() {
    setQ("");
    setTopic("all");
    setCategory("all");
    setLevel("all");
    setMethod("all");
    setOnlineOnly(false);
    setSavedOnly(false);
  }

  return (
    <div>
      <PageHeader title="Discover" description="Find people who can help you learn, or who want to learn what you know." />

      <div className="sticky top-16 z-20 -mx-4 mb-5 border-b bg-background/90 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border sm:bg-surface/95 sm:shadow-card">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, topic, language or city"
              aria-label="Search people"
              className="h-10 w-full rounded-lg border bg-surface pr-9 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
            />
            {q && (
              <button onClick={() => setQ("")} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground" aria-label="Clear search">
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button variant="outline" className="h-10 lg:hidden" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal /> Filters{activeFilters > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">{activeFilters}</span>}
          </Button>
        </div>

        <div className={cn("mt-3 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid lg:grid-cols-6", showFilters ? "grid" : "hidden")}>
          <FilterSelect label="Topic" value={topic} onChange={setTopic} options={[["all", "All topics"], ...state.topics.filter((t) => t.active).map((t) => [t.id, t.name] as [string, string])]} />
          <FilterSelect label="Category" value={category} onChange={setCategory} options={[["all", "All categories"], ...TOPIC_CATEGORIES.map((c) => [c, c] as [string, string])]} />
          <FilterSelect label="Teaches at least" value={level} onChange={setLevel} options={[["all", "Any level"], ...SKILL_LEVELS.map((l) => [l, SKILL_LABEL[l]] as [string, string])]} />
          <FilterSelect label="Meets over" value={method} onChange={setMethod} options={[["all", "Any method"], ...METHODS.map((m) => [m, METHOD_LABEL[m]] as [string, string])]} />
          <FilterSelect label="Sort by" value={sort} onChange={(v) => setSort(v as Sort)} options={[["best", "Best for now"], ["rating", "Highest rated"], ["sessions", "Most experienced"]]} />
          <div className="flex items-center gap-4 sm:col-span-1">
            <div className="flex items-center gap-2">
              <Switch id="online-only" checked={onlineOnly} onCheckedChange={setOnlineOnly} />
              <Label htmlFor="online-only" className="text-sm">Online</Label>
            </div>
            <button
              onClick={() => setSavedOnly((s) => !s)}
              aria-pressed={savedOnly}
              className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors", savedOnly ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              <Bookmark className={cn("size-4", savedOnly && "fill-current")} /> Saved
            </button>
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm">
        <p className="text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">{results.length}</span> {results.length === 1 ? "person" : "people"} found
        </p>
        {activeFilters > 0 && (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            Clear filters
          </Button>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No one matches those filters"
          description="Try a broader topic, turn off 'Online', or clear the filters."
          action={<Button onClick={clearAll}>Clear filters</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((p) => (
            <PersonCard key={p.id} person={p} highlightTopicId={topic !== "all" ? topic : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn(value !== "all" && value !== "best" && "border-primary/40 bg-primary-soft/50")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
