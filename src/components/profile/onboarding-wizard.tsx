"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { profileDetailsSchema, type ProfileDetailsInput } from "@/lib/validation";
import { friendlyError } from "@/lib/errors";
import { saveUserTopics } from "@/lib/profile-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AvatarUpload } from "@/components/profile/avatar-upload";
import { LanguagePicker } from "@/components/profile/language-picker";
import { TopicPicker, type TopicOption, type TopicSelection } from "@/components/profile/topic-picker";
import { cn } from "@/lib/utils";

type Initial = {
  display_name: string;
  bio: string;
  avatar_url: string | null;
  availability: boolean;
  languages: string[];
  learn: TopicSelection;
  teach: TopicSelection;
};

const STEPS = ["About you", "Learn", "Teach", "Languages"] as const;

export function OnboardingWizard({
  userId,
  username,
  initial,
  topics,
}: {
  userId: string;
  username: string;
  initial: Initial;
  topics: TopicOption[];
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatar_url);
  const [learn, setLearn] = useState<TopicSelection>(initial.learn);
  const [teach, setTeach] = useState<TopicSelection>(initial.teach);
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  const [available, setAvailable] = useState(initial.availability);

  const form = useForm<ProfileDetailsInput>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: { display_name: initial.display_name, bio: initial.bio },
  });
  const displayName = useWatch({ control: form.control, name: "display_name" });

  async function next() {
    if (step === 0) {
      const ok = await form.trigger();
      if (!ok) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function finish() {
    if (Object.keys(learn).length + Object.keys(teach).length === 0) {
      toast.error("Choose at least one topic to learn or teach.");
      setStep(1);
      return;
    }
    const details = form.getValues();
    setSaving(true);
    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          display_name: details.display_name.trim(),
          bio: details.bio.trim(),
          avatar_url: avatarUrl,
          availability: available ? "available" : "unavailable",
        })
        .eq("id", userId);
      if (profileError) throw profileError;

      const { error: prefError } = await supabase.from("user_preferences").update({ languages }).eq("user_id", userId);
      if (prefError) throw prefError;

      await saveUserTopics(supabase, userId, "learn", learn);
      await saveUserTopics(supabase, userId, "teach", teach);

      const { error: doneError } = await supabase.rpc("complete_onboarding");
      if (doneError) throw doneError;

      toast.success("Welcome to TalkWise");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(friendlyError(e as { message?: string }, "Could not save your profile. Please try again."));
      setSaving(false);
    }
  }

  const motionProps = reduceMotion
    ? {}
    : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.18 } };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Set up your profile</h1>
        <p className="mt-1 text-muted-foreground">A few details help us match you with the right people. It takes about a minute.</p>
        <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className="grid gap-1.5" aria-current={i === step ? "step" : undefined}>
              <span className={cn("h-1 rounded-full", i <= step ? "bg-primary" : "bg-border")} />
              <span className={cn("text-xs", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>{label}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-lg border bg-surface p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div key={step} {...motionProps}>
            {step === 0 && (
              <div className="grid gap-6">
                <div>
                  <h2 className="text-lg font-semibold">About you</h2>
                  <p className="text-sm text-muted-foreground">Your username is @{username}. Your display name is what other members see.</p>
                </div>
                <AvatarUpload userId={userId} name={displayName || username} value={avatarUrl} onChange={setAvatarUrl} />
                <div className="grid gap-2">
                  <Label htmlFor="display_name">Display name</Label>
                  <Input id="display_name" maxLength={50} aria-invalid={Boolean(form.formState.errors.display_name)} {...form.register("display_name")} />
                  {form.formState.errors.display_name && (
                    <p className="text-sm text-destructive">{form.formState.errors.display_name.message}</p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="bio">
                    Short bio <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <Textarea
                    id="bio"
                    rows={3}
                    maxLength={500}
                    placeholder="What are you studying or working on? What do you enjoy explaining?"
                    {...form.register("bio")}
                  />
                  {form.formState.errors.bio && <p className="text-sm text-destructive">{form.formState.errors.bio.message}</p>}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-5">
                <div>
                  <h2 className="text-lg font-semibold">What do you want to learn?</h2>
                  <p className="text-sm text-muted-foreground">Pick topics and set your current level so helpers know where to start.</p>
                </div>
                <TopicPicker topics={topics} value={learn} onChange={setLearn} levelLabel="Your current level" idPrefix="learn" />
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-5">
                <div>
                  <h2 className="text-lg font-semibold">What can you help with?</h2>
                  <p className="text-sm text-muted-foreground">
                    Choose topics you are comfortable explaining. Be honest about your level; you can skip this for now.
                  </p>
                </div>
                <TopicPicker topics={topics} value={teach} onChange={setTeach} levelLabel="Your teaching level" idPrefix="teach" />
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-6">
                <div>
                  <h2 className="text-lg font-semibold">Languages and availability</h2>
                  <p className="text-sm text-muted-foreground">Choose the languages you are comfortable learning or teaching in.</p>
                </div>
                <LanguagePicker value={languages} onChange={setLanguages} />
                <div className="flex items-start justify-between gap-4 rounded-md border p-4">
                  <div>
                    <Label htmlFor="available">Available to help now</Label>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Learners can send you immediate requests while this is on. You can change it any time from your dashboard.
                    </p>
                  </div>
                  <Switch id="available" checked={available} onCheckedChange={setAvailable} />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3 border-t pt-5">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || saving}>
            <ArrowLeft /> Back
          </Button>
          <div className="flex gap-2">
            {(step === 2 || step === 3) && step < STEPS.length - 1 && (
              <Button type="button" variant="outline" onClick={next} disabled={saving}>
                Skip
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={next}>
                Continue <ArrowRight />
              </Button>
            ) : (
              <Button type="button" onClick={finish} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : <Check />} Finish setup
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
