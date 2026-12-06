import { notFound } from "next/navigation";
import { idSchema } from "@/lib/validation";
import { LearningRoom } from "@/components/sessions";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  return <LearningRoom id={id} />;
}
