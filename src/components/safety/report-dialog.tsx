"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { reportSchema, type ReportInput } from "@/lib/validation";
import { REPORT_REASONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export function ReportDialog({
  userId,
  name,
  sessionId,
  conversationId,
  size = "sm",
  variant = "outline",
}: {
  userId: string;
  name: string;
  sessionId?: string;
  conversationId?: string;
  size?: "sm" | "default";
  variant?: "outline" | "ghost";
}) {
  const supabase = getSupabaseBrowserClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useForm<ReportInput>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: undefined, description: "" },
  });

  async function onSubmit(values: ReportInput) {
    setBusy(true);
    const { error } = await supabase.rpc("submit_report", {
      p_reported_user_id: userId,
      p_reason: values.reason,
      p_description: values.description,
      p_session_id: sessionId,
      p_conversation_id: conversationId,
    });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Report submitted. An administrator will review it.");
    form.reset();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size} variant={variant}>
          <Flag /> Report
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report {name}</DialogTitle>
          <DialogDescription>
            Reports are private. {name} will not be told who reported them. Administrators review every report.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5" noValidate>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Reason</legend>
            <Controller
              control={form.control}
              name="reason"
              render={({ field }) => (
                <RadioGroup value={field.value ?? ""} onValueChange={field.onChange} className="gap-2.5">
                  {REPORT_REASONS.map((r) => (
                    <div key={r.value} className="flex items-center gap-2">
                      <RadioGroupItem id={`reason-${r.value}`} value={r.value} />
                      <Label htmlFor={`reason-${r.value}`} className="font-normal">
                        {r.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              )}
            />
            {form.formState.errors.reason && <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p>}
          </fieldset>
          <div className="grid gap-2">
            <Label htmlFor="report-description">
              Details <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea id="report-description" rows={4} maxLength={2000} placeholder="What happened?" {...form.register("description")} />
            {form.formState.errors.description && <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Submit report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
