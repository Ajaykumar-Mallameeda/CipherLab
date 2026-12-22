import { notFound } from "next/navigation";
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
      <section className="panel">
        <p>This workspace section is planned for curriculum migration.</p>
      </section>
    </main>
  );
}
