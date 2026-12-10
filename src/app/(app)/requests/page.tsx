import type { Metadata } from "next";
import { RequestsView } from "./view";

export const metadata: Metadata = { title: "Requests" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const initial = tab === "sent" || tab === "history" ? tab : "received";
  return <RequestsView initialTab={initial} />;
}
