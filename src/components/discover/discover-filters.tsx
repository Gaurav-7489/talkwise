"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGES, SKILL_LABEL, SKILL_LEVELS } from "@/lib/constants";

const ANY = "any";

export function DiscoverFilters({
  categories,
  topics,
}: {
  categories: string[];
  topics: { id: string; name: string; category: string }[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [showMore, setShowMore] = useState(false);

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "" || v === ANY) next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    startTransition(() => router.push(`/discover?${next.toString()}`, { scroll: false }));
  }

  const category = params.get("category") ?? ANY;
  const visibleTopics = category === ANY ? topics : topics.filter((t) => t.category === category);
  const activeCount = ["category", "topic", "level", "lang", "available", "online", "rating"].filter((k) => params.get(k)).length;

  return (
    <div className="space-y-3 rounded-lg border bg-surface p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <form
          className="relative flex-1"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: q.trim() });
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by topic or name"
            className="pl-9"
            aria-label="Search helpers"
          />
        </form>
        <div className="flex gap-2">
          <Select value={params.get("sort") ?? "relevance"} onValueChange={(v) => update({ sort: v === "relevance" ? null : v })}>
            <SelectTrigger className="w-40" aria-label="Sort by">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Best match</SelectItem>
              <SelectItem value="rating">Highest rated</SelectItem>
              <SelectItem value="sessions">Most sessions</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setShowMore((s) => !s)} aria-expanded={showMore} aria-controls="more-filters">
            <SlidersHorizontal /> Filters{activeCount > 0 && ` (${activeCount})`}
          </Button>
        </div>
      </div>

      <div id="more-filters" hidden={!showMore && activeCount === 0} className="grid gap-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-1.5">
          <Label htmlFor="f-category" className="text-xs text-muted-foreground">Category</Label>
          <Select value={category} onValueChange={(v) => update({ category: v, topic: null })}>
            <SelectTrigger id="f-category"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-topic" className="text-xs text-muted-foreground">Topic</Label>
          <Select value={params.get("topic") ?? ANY} onValueChange={(v) => update({ topic: v })}>
            <SelectTrigger id="f-topic"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any topic</SelectItem>
              {visibleTopics.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-level" className="text-xs text-muted-foreground">Helper skill level (at least)</Label>
          <Select value={params.get("level") ?? ANY} onValueChange={(v) => update({ level: v })}>
            <SelectTrigger id="f-level"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any level</SelectItem>
              {SKILL_LEVELS.map((l) => (
                <SelectItem key={l} value={l}>{SKILL_LABEL[l]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-lang" className="text-xs text-muted-foreground">Language</Label>
          <Select value={params.get("lang") ?? ANY} onValueChange={(v) => update({ lang: v })}>
            <SelectTrigger id="f-lang"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any language</SelectItem>
              {LANGUAGES.map((l) => (
                <SelectItem key={l} value={l}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="f-rating" className="text-xs text-muted-foreground">Minimum rating</Label>
          <Select value={params.get("rating") ?? ANY} onValueChange={(v) => update({ rating: v })}>
            <SelectTrigger id="f-rating"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any rating</SelectItem>
              <SelectItem value="3">3+ stars</SelectItem>
              <SelectItem value="4">4+ stars</SelectItem>
              <SelectItem value="4.5">4.5+ stars</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3 sm:pt-5">
          <Switch id="f-available" checked={params.get("available") === "1"} onCheckedChange={(v) => update({ available: v ? "1" : null })} />
          <Label htmlFor="f-available">Available now</Label>
        </div>
        <div className="flex items-center gap-3 sm:pt-5">
          <Switch id="f-online" checked={params.get("online") === "1"} onCheckedChange={(v) => update({ online: v ? "1" : null })} />
          <Label htmlFor="f-online">Online now</Label>
        </div>
        <div className="flex items-center sm:pt-5">
          {activeCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ("");
                startTransition(() => router.push("/discover"));
              }}
            >
              <X /> Clear filters
            </Button>
          )}
        </div>
      </div>
      {pending && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
          <Loader2 className="size-3 animate-spin" /> Updating results…
        </p>
      )}
    </div>
  );
}
