import { requireAdmin } from "@/lib/auth/session";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("reports").select("id", { count: "exact", head: true }).in("status", ["open", "reviewing"]);
  return (
    <div>
      <div className="mb-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Administration</p>
      </div>
      <AdminNav openReports={count ?? 0} />
      {children}
    </div>
  );
}
