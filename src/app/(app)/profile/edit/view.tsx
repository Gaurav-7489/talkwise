"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { PersonAvatar, gradientFor } from "@/components/demo/avatar";
import { METHOD_ICON, SectionTitle } from "@/components/demo/bits";
import { updateMe, useDemo } from "@/lib/demo/store";
import type { TopicLink } from "@/lib/demo/types";
import { LANGUAGES, METHOD_LABEL, METHODS, SKILL_LABEL, SKILL_LEVELS, type CommunicationMethod, type SkillLevel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function ProfileEditView() {
  const state = useDemo();
  const router = useRouter();
  const me = state.me;
  const [name, setName] = useState(me.name);
  const [username, setUsername] = useState(me.username);
  const [pronouns, setPronouns] = useState(me.pronouns ?? "");
  const [headline, setHeadline] = useState(me.headline);
  const [bio, setBio] = useState(me.bio);
  const [location, setLocation] = useState(me.location);
  const [languages, setLanguages] = useState<string[]>(me.languages);
  const [methods, setMethods] = useState<CommunicationMethod[]>(me.methods);
  const [hue, setHue] = useState(me.hue);
  const [teaches, setTeaches] = useState<TopicLink[]>(me.teaches);
  const [learns, setLearns] = useState<TopicLink[]>(me.learns);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function save(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter at least 2 characters.";
    if (!/^[a-z0-9._]{3,24}$/.test(username)) next.username = "3–24 lowercase letters, numbers, dots or underscores.";
    else if (state.people.some((p) => p.username === username)) next.username = "That username is taken.";
    if (languages.length === 0) next.languages = "Pick at least one language.";
    if (methods.length === 0) next.methods = "Pick at least one way to meet.";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    updateMe({ name: name.trim(), username, pronouns: pronouns.trim() || undefined, headline: headline.trim(), bio: bio.trim(), location: location.trim(), languages, methods, hue, teaches, learns });
    toast.success("Profile saved");
    router.push("/profile");
  }

  return (
    <form onSubmit={save} className="space-y-6" noValidate>
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/profile">
          <ArrowLeft /> Back to profile
        </Link>
      </Button>
      <PageHeader
        title="Edit profile"
        description="This is what other members see."
        actions={
          <>
            <Button type="button" variant="outline" asChild>
              <Link href="/profile">Cancel</Link>
            </Button>
            <Button type="submit">Save changes</Button>
          </>
        }
      />

      <Card>
        <SectionTitle title="Basics" />
        <div className="grid grid-cols-1 gap-5 px-5 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <PersonAvatar name={name || "?"} hue={hue} size="lg" />
            <div>
              <p className="mb-2 text-sm font-medium">Avatar colour</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar colour">
                {Array.from({ length: 12 }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={hue === i}
                    aria-label={`Colour ${i + 1}`}
                    onClick={() => setHue(i)}
                    className={cn("flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110", hue === i && "ring-2 ring-foreground")}
                    style={{ backgroundImage: gradientFor(i) }}
                  >
                    {hue === i && <Check className="size-3.5 text-white" aria-hidden />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="name" label="Display name" error={errors.name}>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-invalid={!!errors.name} />
            </Field>
            <Field id="username" label="Username" error={errors.username}>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                <Input id="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={24} className="pl-7" aria-invalid={!!errors.username} />
              </div>
            </Field>
            <Field id="pronouns" label="Pronouns (optional)">
              <Input id="pronouns" value={pronouns} onChange={(e) => setPronouns(e.target.value)} maxLength={20} placeholder="e.g. she/her" />
            </Field>
            <Field id="location" label="Location">
              <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={60} />
            </Field>
          </div>
          <Field id="headline" label="Headline">
            <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={80} />
          </Field>
          <Field id="bio" label="Bio" hint={`${bio.length}/600`}>
            <Textarea id="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={600} />
          </Field>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TopicEditor title="Topics I can teach" links={teaches} onChange={setTeaches} exclude={learns.map((l) => l.topicId)} defaultLevel="intermediate" />
        <TopicEditor title="Topics I want to learn" links={learns} onChange={setLearns} exclude={teaches.map((l) => l.topicId)} defaultLevel="beginner" />
      </div>

      <Card>
        <SectionTitle title="Languages and meeting preferences" />
        <div className="grid grid-cols-1 gap-5 px-5 pb-5">
          <div>
            <p className="mb-2 text-sm font-medium">Languages you speak</p>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((l) => {
                const on = languages.includes(l);
                return (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setLanguages((x) => (on ? x.filter((y) => y !== l) : [...x, l]))}
                    className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-accent")}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
            {errors.languages && <p className="mt-1.5 text-sm text-destructive">{errors.languages}</p>}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Ways you&apos;re happy to meet</p>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              {METHODS.map((m) => {
                const on = methods.includes(m);
                const Icon = METHOD_ICON[m];
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMethods((x) => (on ? x.filter((y) => y !== m) : [...x, m]))}
                    className={cn("flex flex-col items-center gap-1 rounded-lg border py-3 text-sm font-medium transition-colors", on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "hover:bg-accent")}
                  >
                    <Icon className="size-4" aria-hidden />
                    {METHOD_LABEL[m]}
                  </button>
                );
              })}
            </div>
            {errors.methods && <p className="mt-1.5 text-sm text-destructive">{errors.methods}</p>}
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" asChild>
          <Link href="/profile">Cancel</Link>
        </Button>
        <Button type="submit">Save changes</Button>
      </div>
    </form>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        {hint && <span className="text-xs text-muted-foreground tabular-nums">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function TopicEditor({
  title,
  links,
  onChange,
  exclude,
  defaultLevel,
}: {
  title: string;
  links: TopicLink[];
  onChange: (l: TopicLink[]) => void;
  exclude: string[];
  defaultLevel: SkillLevel;
}) {
  const state = useDemo();
  const [adding, setAdding] = useState("");
  const available = state.topics.filter((t) => t.active && !links.some((l) => l.topicId === t.id) && !exclude.includes(t.id));
  return (
    <Card>
      <SectionTitle title={title} />
      <div className="px-5 pb-5">
        <ul className="space-y-2">
          {links.length === 0 && <li className="text-sm text-muted-foreground">No topics yet.</li>}
          {links.map((l) => (
            <li key={l.topicId} className="flex items-center gap-2 rounded-lg border px-3 py-2">
              <span className="flex-1 truncate text-sm font-medium">{state.topics.find((t) => t.id === l.topicId)?.name}</span>
              <Select value={l.level} onValueChange={(v) => onChange(links.map((x) => (x.topicId === l.topicId ? { ...x, level: v as SkillLevel } : x)))}>
                <SelectTrigger className="h-8 w-36" aria-label="Level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SKILL_LEVELS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SKILL_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove topic" onClick={() => onChange(links.filter((x) => x.topicId !== l.topicId))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Select value={adding} onValueChange={setAdding}>
            <SelectTrigger aria-label="Add a topic">
              <SelectValue placeholder="Add a topic…" />
            </SelectTrigger>
            <SelectContent>
              {available.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={!adding}
            onClick={() => {
              onChange([...links, { topicId: adding, level: defaultLevel }]);
              setAdding("");
            }}
          >
            <Plus /> Add
          </Button>
        </div>
      </div>
    </Card>
  );
}
