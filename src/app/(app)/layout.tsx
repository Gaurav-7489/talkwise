import { DemoProvider } from "@/components/demo/demo-provider";
import { DemoShell } from "@/components/demo/shell";

/**
 * Demo build: no sign-in. Every page reads sample data from the browser
 * (see src/lib/demo). The Supabase-backed layout is kept in src/legacy.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <DemoShell>{children}</DemoShell>
    </DemoProvider>
  );
}
