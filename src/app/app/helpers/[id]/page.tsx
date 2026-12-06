import { notFound } from "next/navigation";
import { idSchema } from "@/lib/validation";
import { HelperProfile } from "@/components/discover";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  return <HelperProfile id={id} />;
}
