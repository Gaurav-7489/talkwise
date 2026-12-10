import type { Metadata } from "next";
import { SessionDetailView } from "./view";

export const metadata: Metadata = { title: "Session" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ feedback?: string }> }) {
  const [{ id }, { feedback }] = await Promise.all([params, searchParams]);
  return <SessionDetailView id={id} openFeedback={feedback === "1"} />;
}
