"use client";

import { Check } from "lucide-react";
import { LANGUAGES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function LanguagePicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  function toggle(lang: string) {
    if (value.includes(lang)) onChange(value.filter((l) => l !== lang));
    else if (value.length < 10) onChange([...value, lang]);
  }
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Preferred languages">
      {LANGUAGES.map((lang) => {
        const on = value.includes(lang);
        return (
          <button
            key={lang}
            type="button"
            onClick={() => toggle(lang)}
            aria-pressed={on}
            disabled={!on && value.length >= 10}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors disabled:opacity-40",
              on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "bg-surface hover:bg-accent",
            )}
          >
            {on && <Check className="size-3.5" aria-hidden />}
            {lang}
          </button>
        );
      })}
    </div>
  );
}
