"use client";

import { useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SKILL_LABEL, SKILL_LEVELS, type SkillLevel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type TopicOption = { id: string; name: string; category: string };
export type TopicSelection = Record<string, SkillLevel>;

export function TopicPicker({
  topics,
  value,
  onChange,
  levelLabel,
  disabledIds,
  idPrefix,
}: {
  topics: TopicOption[];
  value: TopicSelection;
  onChange: (next: TopicSelection) => void;
  levelLabel: string;
  disabledIds?: Set<string>;
  idPrefix: string;
}) {
  const [query, setQuery] = useState("");
  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, TopicOption[]>();
    for (const t of topics) {
      if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) continue;
      const list = map.get(t.category) ?? [];
      list.push(t);
      map.set(t.category, list);
    }
    return [...map.entries()];
  }, [topics, query]);

  const selected = topics.filter((t) => value[t.id]);

  function toggle(id: string) {
    const next = { ...value };
    if (next[id]) delete next[id];
    else next[id] = "beginner";
    onChange(next);
  }

  return (
    <div className="grid gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search topics"
          className="pl-9"
          aria-label="Search topics"
        />
      </div>

      <div className="max-h-72 space-y-4 overflow-y-auto rounded-md border p-3">
        {grouped.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No topics match your search.</p>}
        {grouped.map(([category, list]) => (
          <fieldset key={category}>
            <legend className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{category}</legend>
            <div className="flex flex-wrap gap-2">
              {list.map((t) => {
                const on = Boolean(value[t.id]);
                const disabled = disabledIds?.has(t.id) && !on;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggle(t.id)}
                    disabled={disabled}
                    aria-pressed={on}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                      on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "bg-surface hover:bg-accent",
                    )}
                  >
                    {on && <Check className="size-3.5" aria-hidden />}
                    {t.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="grid gap-2">
          <p className="text-sm font-medium">{levelLabel}</p>
          <ul className="grid gap-2">
            {selected.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-md border bg-surface px-3 py-2">
                <span className="flex-1 truncate text-sm">{t.name}</span>
                <Select value={value[t.id]} onValueChange={(v) => onChange({ ...value, [t.id]: v as SkillLevel })}>
                  <SelectTrigger className="h-8 w-36" aria-label={`${t.name} level`} id={`${idPrefix}-${t.id}`}>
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
                <button
                  type="button"
                  onClick={() => toggle(t.id)}
                  className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
                  aria-label={`Remove ${t.name}`}
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
