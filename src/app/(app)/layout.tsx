import { redirect } from "next/navigation";
import { DemoProvider } from "@/components/demo/demo-provider";
import { DemoShell } from "@/components/demo/shell";
import { getSessionUser } from "@/lib/auth/session";

/**
 * Signed-in area. The proxy already sends signed-out visitors to /login; this
 * check is a second line of defence. Page data is sample data kept in the
 * browser (see src/lib/demo).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <DemoProvider>
      <DemoShell signedInAs={user}>{children}</DemoShell>
    </DemoProvider>
  );
}
