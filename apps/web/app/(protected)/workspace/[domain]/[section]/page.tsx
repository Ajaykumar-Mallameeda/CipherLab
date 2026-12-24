import { notFound } from "next/navigation";
import { LabFoundation } from "@/components/lab-foundation";
const sections: Record<string, string> = {
  studio: "Experiment Studio",
  playground: "Security Playground",
  sandbox: "Sandbox",
  challenges: "Challenges",
  notebook: "Experiment Notebook",
  resources: "Resources",
  pki: "PKI and certificate trust",
};
export default async function Section({
  params,
  searchParams,
}: {
  params: Promise<{ section: string; domain: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ section, domain }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  if (!sections[section]) notFound();
  return (
    <main className="lab-section">
      {!["studio", "playground", "sandbox", "notebook", "pki"].includes(
        section,
      ) && <h1>{sections[section]}</h1>}
      <LabFoundation
        key={JSON.stringify(query)}
        section={section}
        domain={domain}
      />
    </main>
  );
}
