import { Curriculum } from "@/features/curriculum";
export default async function Workspace({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  return (
    <main className="stack">
      <h1>Workspace overview</h1>
      <p>Choose a curriculum category to continue.</p>
      <Curriculum domain={domain} />
    </main>
  );
}
