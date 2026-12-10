"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function AvailabilityToggle({ userId, initial, compact }: { userId: string; initial: boolean; compact?: boolean }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [available, setAvailable] = useState(initial);
  const [pending, startTransition] = useTransition();

  function update(next: boolean) {
    setAvailable(next);
    startTransition(async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ availability: next ? "available" : "unavailable" })
        .eq("id", userId);
      if (error) {
        setAvailable(!next);
        toast.error("Could not update availability.");
        return;
      }
      toast.success(next ? "You are available to help" : "You are no longer available");
      router.refresh();
    });
  }

  return (
    <div className={cn("flex items-center gap-3", !compact && "rounded-lg border bg-surface px-4 py-3")}>
      <span className={cn("size-2 rounded-full", available ? "bg-success" : "bg-muted-foreground/40")} aria-hidden />
      <Label htmlFor="availability-toggle" className="cursor-pointer">
        {available ? "Available to help" : "Not available"}
      </Label>
      <Switch id="availability-toggle" checked={available} onCheckedChange={update} disabled={pending} aria-label="Available to help" />
    </div>
  );
}
