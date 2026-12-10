"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { feedbackSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function StarInput({ id, label, value, onChange, error }: { id: string; label: string; value: number; onChange: (v: number) => void; error?: string }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="space-y-1.5">
      <legend id={id} className="text-sm font-medium">
        {label}
      </legend>
      <div className="flex items-center gap-1" role="radiogroup" aria-labelledby={id} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} of 5 – ${LABELS[n]}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            className="rounded-sm p-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Star className={cn("size-7 transition-colors", n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">{shown ? LABELS[shown] : ""}</span>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </fieldset>
  );
}

export function FeedbackDialog({ sessionId, otherName, defaultOpen }: { sessionId: string; otherName: string; defaultOpen: boolean }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(defaultOpen);
  const [values, setValues] = useState({ rating: 0, helpfulness: 0, communication_quality: 0, comment: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next && defaultOpen) router.replace(pathname, { scroll: false });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] = issue.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { error } = await supabase.rpc("submit_feedback", {
      p_session_id: sessionId,
      p_rating: parsed.data.rating,
      p_helpfulness: parsed.data.helpfulness,
      p_communication_quality: parsed.data.communication_quality,
      p_comment: parsed.data.comment,
    });
    setSubmitting(false);
    if (error) {
      toast.error(friendlyError(error));
      if (error.message === "duplicate_feedback") onOpenChange(false);
      return;
    }
    toast.success("Thank you for your feedback");
    setOpen(false);
    router.replace(pathname, { scroll: false });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Star /> Leave feedback
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>How was your session with {otherName}?</DialogTitle>
            <DialogDescription>Your ratings help others choose helpers. Feedback can be submitted once per session.</DialogDescription>
          </DialogHeader>
          <StarInput id="fb-rating" label="Overall rating" value={values.rating} onChange={(v) => setValues((s) => ({ ...s, rating: v }))} error={errors.rating} />
          <StarInput
            id="fb-helpfulness"
            label="Helpfulness"
            value={values.helpfulness}
            onChange={(v) => setValues((s) => ({ ...s, helpfulness: v }))}
            error={errors.helpfulness}
          />
          <StarInput
            id="fb-communication"
            label="Communication"
            value={values.communication_quality}
            onChange={(v) => setValues((s) => ({ ...s, communication_quality: v }))}
            error={errors.communication_quality}
          />
          <div className="space-y-1.5">
            <Label htmlFor="fb-comment">Comment (optional)</Label>
            <Textarea
              id="fb-comment"
              rows={3}
              maxLength={1000}
              value={values.comment}
              onChange={(e) => setValues((s) => ({ ...s, comment: e.target.value }))}
              placeholder="What went well? What could be better?"
            />
            {errors.comment && <p className="text-xs text-destructive">{errors.comment}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Later
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="animate-spin" />} Submit feedback
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
