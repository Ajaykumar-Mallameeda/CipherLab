import { notFound } from "next/navigation";
import { VisualTeachingWorkspace } from "@/features/visual-teaching/VisualTeachingWorkspace";

export default async function TeachPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  if (domain !== "cryptography") notFound();
  return <VisualTeachingWorkspace />;
}
