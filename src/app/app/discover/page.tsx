import { Discover } from "@/components/discover";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  return <Discover initialTopic={(await searchParams).topic || ""} />;
}
