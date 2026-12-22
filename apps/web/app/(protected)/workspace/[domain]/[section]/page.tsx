import { notFound } from "next/navigation";
import { LabFoundation } from "@/components/lab-foundation";
const sections: Record<string, string> = {
  studio: "Experiment Studio",
  playground: "Security Playground",
  sandbox: "Sandbox",
  challenges: "Challenges",
  notebook: "Notebook",
  resources: "Resources",
};
export default async function Section({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections[section]) notFound();
  return (
    <main>
      <h1>{sections[section]}</h1>
      <LabFoundation section={section} />
    </main>
  );
}
