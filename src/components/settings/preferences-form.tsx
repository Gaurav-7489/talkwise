"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const NOTIFICATION_OPTIONS = [
  { key: "requests", label: "Learning requests", hint: "New, accepted, declined and expired requests" },
  { key: "sessions", label: "Sessions", hint: "Reminders, starts and cancellations" },
  { key: "messages", label: "Messages", hint: "New chat messages" },
  { key: "matches", label: "Matches", hint: "A helper becomes available for a topic you queued" },
  { key: "feedback", label: "Feedback", hint: "Feedback reminders and feedback you receive" },
  { key: "calls", label: "Missed calls", hint: "Incoming calls always ring while you are online" },
] as const;

type Prefs = {
  notification_preferences: Record<string, boolean>;
  appearance: "system" | "light" | "dark";
  discoverable: boolean;
  show_online_status: boolean;
};

function Row({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <Label htmlFor={id} className="font-medium">
          {label}
        </Label>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-hint`} />
    </div>
  );
}

export function PreferencesForm({ userId, initial, section }: { userId: string; initial: Prefs; section: "notifications" | "privacy" | "appearance" }) {
  const supabase = getSupabaseBrowserClient();
  const { setTheme } = useTheme();
  const [prefs, setPrefs] = useState<Prefs>(initial);

  async function save(patch: Partial<Prefs>) {
    const prev = prefs;
    const next = { ...prefs, ...patch };
    setPrefs(next);
    const { error } = await supabase.from("user_preferences").update(patch).eq("user_id", userId);
    if (error) {
      setPrefs(prev);
      toast.error("Could not save your settings");
      return false;
    }
    toast.success("Settings saved");
    return true;
  }

  if (section === "notifications") {
    return (
      <div className="divide-y">
        {NOTIFICATION_OPTIONS.map((o) => (
          <Row
            key={o.key}
            id={`notify-${o.key}`}
            label={o.label}
            hint={o.hint}
            checked={prefs.notification_preferences[o.key] !== false}
            onChange={(v) => void save({ notification_preferences: { ...prefs.notification_preferences, [o.key]: v } })}
          />
        ))}
      </div>
    );
  }

  if (section === "privacy") {
    return (
      <div className="divide-y">
        <Row
          id="discoverable"
          label="Appear in discovery and matching"
          hint="When off, learners cannot find you as a helper. Existing sessions are not affected."
          checked={prefs.discoverable}
          onChange={(v) => void save({ discoverable: v })}
        />
        <Row
          id="show-online"
          label="Show when I'm online"
          hint="When off, other members always see you as offline."
          checked={prefs.show_online_status}
          onChange={(v) => void save({ show_online_status: v })}
        />
      </div>
    );
  }

  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={prefs.appearance === o.value}
          onClick={() => {
            setTheme(o.value);
            void save({ appearance: o.value });
          }}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border p-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            prefs.appearance === o.value ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-muted",
          )}
        >
          <o.icon className="size-5" aria-hidden />
          {o.label}
        </button>
      ))}
    </div>
  );
}
