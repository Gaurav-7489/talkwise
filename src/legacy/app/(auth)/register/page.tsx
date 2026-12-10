import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <div className="rounded-lg border bg-surface p-6 shadow-xs sm:p-8">
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Choose a username and password. No email needed.</p>
      <AuthForm mode="register" />
    </div>
  );
}
