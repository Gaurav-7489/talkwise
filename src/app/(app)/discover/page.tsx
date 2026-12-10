import type { Metadata } from "next";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { DiscoverFilters } from "@/components/discover/discover-filters";
import { HelperCard, type HelperCardData } from "@/components/discover/helper-card";
import { SKILL_LEVELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Discover helpers" };

const PAGE_SIZE = 12;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireOnboardedUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const page = Math.max(1, Number.parseInt(get("page") ?? "1", 10) || 1);
  const topicId = get("topic") && UUID.test(get("topic")!) ? get("topic") : undefined;
  const level = SKILL_LEVELS.includes(get("level") as never) ? get("level") : undefined;
  const rating = get("rating") ? Number(get("rating")) : undefined;
  const sort = ["rating", "sessions"].includes(get("sort") ?? "") ? get("sort") : "relevance";

  const [{ data: topics }, { data: helpers, error }] = await Promise.all([
    supabase.from("topics").select("id, name, category").eq("is_active", true).order("name"),
    supabase.rpc("discover_helpers", {
      p_search: get("q")?.slice(0, 80),
      p_category: get("category")?.slice(0, 40),
      p_topic_id: topicId,
      p_skill_level: level,
      p_language: get("lang")?.slice(0, 40),
      p_available_only: get("available") === "1",
      p_online_only: get("online") === "1",
      p_min_rating: rating && rating > 0 && rating <= 5 ? rating : undefined,
      p_sort: sort,
      p_limit: PAGE_SIZE,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
  ]);

  const categories = [...new Set((topics ?? []).map((t) => t.category))].sort();
  const total = Number(helpers?.[0]?.total_count ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(p: number) {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "page") next.set(k, v);
    if (p > 1) next.set("page", String(p));
    return `/discover?${next.toString()}`;
  }

  return (
    <div>
      <PageHeader
        title="Discover helpers"
        description="Find members who can help with what you are learning."
        actions={
          <Button asChild>
            <Link href={topicId ? `/match?topic=${topicId}` : "/match"}>
              <Sparkles /> Smart match
            </Link>
          </Button>
        }
      />
      <DiscoverFilters categories={categories} topics={topics ?? []} />

      <div className="mt-6">
        {error ? (
          <EmptyState icon={Search} title="Could not load helpers" description="Please refresh the page to try again." />
        ) : (helpers ?? []).length === 0 ? (
          <EmptyState
            icon={Search}
            title="No helpers match these filters"
            description="Try removing a filter, or use smart matching to join the queue and get notified when someone is available."
            action={
              <Button asChild variant="outline">
                <Link href="/match">Open smart matching</Link>
              </Button>
            }
          />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground" role="status">
              {total} {total === 1 ? "helper" : "helpers"} found
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {(helpers ?? []).map((h) => (
                <HelperCard
                  key={h.id}
                  highlightTopicId={topicId}
                  helper={{ ...h, rating_avg: h.rating_avg === null ? null : Number(h.rating_avg), teach_topics: h.teach_topics as HelperCardData["teach_topics"] }}
                />
              ))}
            </div>
            {pages > 1 && (
              <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
                <Button asChild variant="outline" size="sm" aria-disabled={page <= 1} className={page <= 1 ? "pointer-events-none opacity-50" : ""}>
                  <Link href={pageHref(page - 1)}>Previous</Link>
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {pages}
                </span>
                <Button asChild variant="outline" size="sm" aria-disabled={page >= pages} className={page >= pages ? "pointer-events-none opacity-50" : ""}>
                  <Link href={pageHref(page + 1)}>Next</Link>
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
