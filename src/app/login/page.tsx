import { AuthPanel } from "@/components/auth-panel";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <AuthPanel
      screen="login"
      confirmationError={(await searchParams).error === "confirmation"}
    />
  );
}
