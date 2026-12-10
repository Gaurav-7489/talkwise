import type { Metadata } from "next";
import { DiscoverView } from "./view";

export const metadata: Metadata = { title: "Discover" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string }> }) {
  const { q, topic } = await searchParams;
  return <DiscoverView initialQuery={typeof q === "string" ? q : ""} initialTopic={typeof topic === "string" ? topic : ""} />;
}
