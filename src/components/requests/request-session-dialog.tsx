"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MessageSquare, Mic, Send, Video } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { learningRequestSchema, type LearningRequestInput } from "@/lib/validation";
import { friendlyError } from "@/lib/errors";
import { SKILL_LABEL, type SkillLevel } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

export type TeachTopic = { topic_id: string; name: string; skill_level: string };

const METHOD_OPTIONS = [
  { value: "chat", label: "Chat", icon: MessageSquare },
  { value: "voice", label: "Voice", icon: Mic },
  { value: "video", label: "Video", icon: Video },
] as const;

export function RequestSessionDialog({
  helper,
  topics,
  defaultTopicId,
  defaultMethod = "chat",
  helperAvailable,
  trigger,
}: {
  helper: { id: string; display_name: string };
  topics: TeachTopic[];
  defaultTopicId?: string;
  defaultMethod?: "chat" | "voice" | "video";
  helperAvailable: boolean;
  trigger?: React.ReactNode;
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<LearningRequestInput>({
    resolver: zodResolver(learningRequestSchema),
    defaultValues: {
      topic_id: defaultTopicId ?? topics[0]?.topic_id ?? "",
      learning_objective: "",
      communication_method: defaultMethod,
      timing: helperAvailable ? "now" : "scheduled",
      requested_time: "",
    },
  });
  const timing = useWatch({ control: form.control, name: "timing" });
  const errors = form.formState.errors;

  async function onSubmit(values: LearningRequestInput) {
    setSubmitting(true);
    const { error } = await supabase.rpc("create_match_request", {
      p_helper_id: helper.id,
      p_topic_id: values.topic_id,
      p_learning_objective: values.learning_objective,
      p_communication_method: values.communication_method,
      p_requested_time: values.timing === "scheduled" && values.requested_time ? new Date(values.requested_time).toISOString() : undefined,
    });
    setSubmitting(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success(`Request sent to ${helper.display_name}`);
    setOpen(false);
    form.reset();
    router.push("/requests?tab=sent");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Send /> Request session
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request a session with {helper.display_name}</DialogTitle>
          <DialogDescription>Tell them what you want to learn. They can accept or decline.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5" noValidate>
          <div className="grid gap-2">
            <Label htmlFor="req-topic">Topic</Label>
            <Controller
              control={form.control}
              name="topic_id"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="req-topic" aria-invalid={Boolean(errors.topic_id)}>
                    <SelectValue placeholder="Choose a topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {topics.map((t) => (
                      <SelectItem key={t.topic_id} value={t.topic_id}>
                        {t.name} · {SKILL_LABEL[t.skill_level as SkillLevel]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.topic_id && <p className="text-sm text-destructive">{errors.topic_id.message}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="req-objective">Learning objective</Label>
            <Textarea
              id="req-objective"
              rows={3}
              maxLength={500}
              placeholder="e.g. I understand loops but get stuck writing recursive functions."
              aria-invalid={Boolean(errors.learning_objective)}
              {...form.register("learning_objective")}
            />
            {errors.learning_objective && <p className="text-sm text-destructive">{errors.learning_objective.message}</p>}
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Preferred communication</legend>
            <Controller
              control={form.control}
              name="communication_method"
              render={({ field }) => (
                <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-3 gap-2">
                  {METHOD_OPTIONS.map((m) => (
                    <Label
                      key={m.value}
                      htmlFor={`method-${m.value}`}
                      className={cn(
                        "flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2.5 font-normal",
                        field.value === m.value && "border-primary bg-primary-soft text-primary-soft-foreground",
                      )}
                    >
                      <RadioGroupItem id={`method-${m.value}`} value={m.value} className="sr-only" />
                      <m.icon className="size-4" aria-hidden /> {m.label}
                    </Label>
                  ))}
                </RadioGroup>
              )}
            />
          </fieldset>

          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">When</legend>
            <Controller
              control={form.control}
              name="timing"
              render={({ field }) => (
                <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-2 sm:grid-cols-2">
                  <Label
                    htmlFor="timing-now"
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-md border p-3 font-normal",
                      !helperAvailable && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <RadioGroupItem id="timing-now" value="now" disabled={!helperAvailable} className="mt-0.5" />
                    <span>
                      <span className="block font-medium">As soon as possible</span>
                      <span className="text-xs text-muted-foreground">
                        {helperAvailable ? "They are available now" : "They are not available right now"}
                      </span>
                    </span>
                  </Label>
                  <Label htmlFor="timing-scheduled" className="flex cursor-pointer items-start gap-2 rounded-md border p-3 font-normal">
                    <RadioGroupItem id="timing-scheduled" value="scheduled" className="mt-0.5" />
                    <span>
                      <span className="block font-medium">Schedule a time</span>
                      <span className="text-xs text-muted-foreground">Pick a date and time</span>
                    </span>
                  </Label>
                </RadioGroup>
              )}
            />
            {timing === "scheduled" && (
              <div className="grid gap-2">
                <Label htmlFor="req-time">Date and time</Label>
                <Input id="req-time" type="datetime-local" aria-invalid={Boolean(errors.requested_time)} {...form.register("requested_time")} />
                {errors.requested_time && <p className="text-sm text-destructive">{errors.requested_time.message}</p>}
              </div>
            )}
          </fieldset>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || topics.length === 0}>
              {submitting ? <Loader2 className="animate-spin" /> : <Send />} Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
