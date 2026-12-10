import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const notice = params.registered ? "Your account was created. Log in to continue." : undefined;
  return (
    <div className="rounded-lg border bg-surface p-6 shadow-xs sm:p-8">
      <h1 className="text-xl font-semibold">Log in to TalkWise</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Use your username and password.</p>
      <AuthForm mode="login" next={next} notice={notice} />
    </div>
  );
}
