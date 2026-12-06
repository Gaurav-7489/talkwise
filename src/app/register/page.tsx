import { AuthPanel } from "@/components/auth-panel";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  return (
    <AuthPanel
      screen="register"
      initialRole={
        (await searchParams).role === "helper" ? "helper" : "learner"
      }
    />
  );
}
