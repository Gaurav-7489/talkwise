"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { profileDetailsSchema, type ProfileDetailsInput } from "@/lib/validation";
import { friendlyError } from "@/lib/errors";
import { saveUserTopics } from "@/lib/profile-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AvatarUpload } from "@/components/profile/avatar-upload";
import { LanguagePicker } from "@/components/profile/language-picker";
import { TopicPicker, type TopicOption, type TopicSelection } from "@/components/profile/topic-picker";

type Initial = {
  display_name: string;
  bio: string;
  avatar_url: string | null;
  availability: boolean;
  languages: string[];
  learn: TopicSelection;
  teach: TopicSelection;
};

export function ProfileEditForm({
  userId,
  username,
  topics,
  initial,
}: {
  userId: string;
  username: string;
  topics: TopicOption[];
  initial: Initial;
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatar_url);
  const [learn, setLearn] = useState(initial.learn);
  const [teach, setTeach] = useState(initial.teach);
  const [languages, setLanguages] = useState(initial.languages);
  const [available, setAvailable] = useState(initial.availability);
  const form = useForm<ProfileDetailsInput>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: { display_name: initial.display_name, bio: initial.bio },
  });
  const displayName = useWatch({ control: form.control, name: "display_name" });

  async function onSubmit(values: ProfileDetailsInput) {
    if (Object.keys(learn).length + Object.keys(teach).length === 0) {
      toast.error("Keep at least one topic to learn or teach.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: values.display_name.trim(),
          bio: values.bio.trim(),
          avatar_url: avatarUrl,
          availability: available ? "available" : "unavailable",
        })
        .eq("id", userId);
      if (error) throw error;
      const { error: prefError } = await supabase.from("user_preferences").update({ languages }).eq("user_id", userId);
      if (prefError) throw prefError;
      await saveUserTopics(supabase, userId, "learn", learn);
      await saveUserTopics(supabase, userId, "teach", teach);
      toast.success("Profile saved");
      router.push("/profile");
      router.refresh();
    } catch (e) {
      toast.error(friendlyError(e as { message?: string }, "Could not save your profile."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Basic details</CardTitle>
          <CardDescription>Your username @{username} cannot be changed.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <AvatarUpload userId={userId} name={displayName || username} value={avatarUrl} onChange={setAvatarUrl} />
          <div className="grid gap-2">
            <Label htmlFor="display_name">Display name</Label>
            <Input id="display_name" maxLength={50} aria-invalid={Boolean(form.formState.errors.display_name)} {...form.register("display_name")} />
            {form.formState.errors.display_name && <p className="text-sm text-destructive">{form.formState.errors.display_name.message}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" rows={4} maxLength={500} {...form.register("bio")} />
            {form.formState.errors.bio && <p className="text-sm text-destructive">{form.formState.errors.bio.message}</p>}
          </div>
          <div className="flex items-center justify-between gap-4 rounded-md border p-4">
            <div>
              <Label htmlFor="available">Available to help now</Label>
              <p className="mt-1 text-sm text-muted-foreground">Learners can send you immediate requests while this is on.</p>
            </div>
            <Switch id="available" checked={available} onCheckedChange={setAvailable} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Topics you want to learn</CardTitle>
        </CardHeader>
        <CardContent>
          <TopicPicker topics={topics} value={learn} onChange={setLearn} levelLabel="Your current level" idPrefix="learn" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Topics you can teach</CardTitle>
        </CardHeader>
        <CardContent>
          <TopicPicker topics={topics} value={teach} onChange={setTeach} levelLabel="Your teaching level" idPrefix="teach" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferred languages</CardTitle>
        </CardHeader>
        <CardContent>
          <LanguagePicker value={languages} onChange={setLanguages} />
        </CardContent>
      </Card>

      <div className="sticky bottom-20 flex justify-end gap-2 lg:bottom-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />} Save changes
        </Button>
      </div>
    </form>
  );
}
