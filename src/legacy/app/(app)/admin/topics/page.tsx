import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { TopicDialog } from "@/components/admin/admin-actions";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Topics · Administration" };

export default async function AdminTopicsPage() {
  const { supabase } = await requireAdmin();
  const [{ data: topics }, { data: overview }] = await Promise.all([
    supabase.from("topics").select("id, name, slug, category, description, is_active").order("category").order("name"),
    supabase.rpc("topic_overview"),
  ]);
  const counts = new Map((overview ?? []).map((o) => [o.id, o]));
  const categories = [...new Set((topics ?? []).map((t) => t.category))];

  return (
    <div>
      <PageHeader title="Topics" description="Create, edit and deactivate learning topics." actions={<TopicDialog categories={categories} />} />
      <div className="overflow-x-auto rounded-lg border bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Topic</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Category</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Helpers</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Learners</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5">
                <span className="sr-only">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(topics ?? []).map((t) => (
              <tr key={t.id} className={t.is_active ? undefined : "text-muted-foreground"}>
                <td className="px-4 py-2.5">
                  <p className="font-medium">{t.name}</p>
                  {t.description && <p className="line-clamp-1 text-xs text-muted-foreground">{t.description}</p>}
                </td>
                <td className="px-4 py-2.5">{t.category}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{counts.get(t.id)?.helpers ?? "—"}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{counts.get(t.id)?.learners ?? "—"}</td>
                <td className="px-4 py-2.5">
                  <Badge variant={t.is_active ? "success" : "secondary"}>{t.is_active ? "Active" : "Inactive"}</Badge>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <TopicDialog topic={t} categories={categories} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
