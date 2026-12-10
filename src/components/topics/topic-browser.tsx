"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, HandHeart, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type TopicRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  helpers: number;
  learners: number;
};

export function TopicBrowser({
  userId,
  topics,
  mine,
}: {
  userId: string;
  topics: TopicRow[];
  mine: { topic_id: string; relationship_type: "learn" | "teach" }[];
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [pending, startTransition] = useTransition();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(topics.map((t) => t.category))], [topics]);
  const mineSet = useMemo(() => new Set(mine.map((m) => `${m.topic_id}:${m.relationship_type}`)), [mine]);

  const filtered = topics.filter((t) => {
    if (category !== "all" && t.category !== category) return false;
    const q = query.trim().toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
  });

  async function toggle(topicId: string, rel: "learn" | "teach") {
    const key = `${topicId}:${rel}`;
    setBusyKey(key);
    const has = mineSet.has(key);
    const { error } = has
      ? await supabase.from("user_topics").delete().eq("user_id", userId).eq("topic_id", topicId).eq("relationship_type", rel)
      : await supabase.from("user_topics").insert({ user_id: userId, topic_id: topicId, relationship_type: rel, skill_level: "beginner" });
    setBusyKey(null);
    if (error) return toast.error(friendlyError(error));
    toast.success(has ? "Topic removed" : rel === "learn" ? "Added to your learning topics" : "Added to your teaching topics");
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search topics" className="pl-9" aria-label="Search topics" />
        </div>
        <Tabs value={category} onValueChange={setCategory}>
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="all">All</TabsTrigger>
            {categories.map((c) => (
              <TabsTrigger key={c} value={c}>
                {c}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">No topics match your search.</p>
      ) : (
        <ul className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-3", pending && "opacity-70")}>
          {filtered.map((t) => {
            const learning = mineSet.has(`${t.id}:learn`);
            const teaching = mineSet.has(`${t.id}:teach`);
            return (
              <li key={t.id} className="flex flex-col rounded-lg border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{t.name}</h3>
                    <p className="text-xs text-muted-foreground">{t.category}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title="Members teaching this topic">
                    <Users className="size-3.5" aria-hidden /> {t.helpers} {t.helpers === 1 ? "helper" : "helpers"}
                  </span>
                </div>
                {t.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{t.description}</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                  <Button
                    size="sm"
                    variant={learning ? "soft" : "outline"}
                    aria-pressed={learning}
                    disabled={busyKey === `${t.id}:learn`}
                    onClick={() => toggle(t.id, "learn")}
                  >
                    <GraduationCap /> {learning ? "Learning" : "Learn"}
                  </Button>
                  <Button
                    size="sm"
                    variant={teaching ? "soft" : "outline"}
                    aria-pressed={teaching}
                    disabled={busyKey === `${t.id}:teach`}
                    onClick={() => toggle(t.id, "teach")}
                  >
                    <HandHeart /> {teaching ? "Teaching" : "Teach"}
                  </Button>
                  <Button asChild size="sm" variant="ghost" className="ml-auto">
                    <Link href={`/discover?topic=${t.id}`}>Find helpers</Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
