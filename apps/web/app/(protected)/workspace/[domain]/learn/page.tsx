import { Curriculum } from "@/features/curriculum";
export default async function Learn({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  return (
    <main className="stack">
      <h1>Learning paths</h1>
      <Curriculum domain={domain} />
    </main>
  );
}
