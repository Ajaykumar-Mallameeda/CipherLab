"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Domain } from "@/lib/types";
const labels: Record<string, string> = {
  learn: "Learning Paths",
  studio: "Experiment Studio",
  playground: "Security Playground",
  sandbox: "Sandbox",
  challenges: "Challenges",
  notebook: "Notebook",
  resources: "Resources",
};
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { domain } = useParams<{ domain: string }>();
  const path = usePathname();
  const [data, setData] = useState<Domain>();
  const [error, setError] = useState("");
  useEffect(() => {
    api<Domain>(`/domains/${encodeURIComponent(domain)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [domain]);
  const base = `/workspace/${domain}`;
  if (error)
    return (
      <main>
        <p role="alert">{error}</p>
        <Link href="/dashboard">Return to Main Dashboard</Link>
      </main>
    );
  if (!data)
    return (
      <main>
        <p role="status">Loading domain…</p>
      </main>
    );
  return (
    <div className="workspace">
      <nav className="nav" aria-label={`${data.name} workspace`}>
        <Link href="/dashboard">← Return to Main Dashboard</Link>
        <h2>{data.name}</h2>
        <Link href={base} aria-current={path === base ? "page" : undefined}>
          Dashboard
        </Link>
        {data.capabilities.map((cap) => (
          <Link
            key={cap}
            href={`${base}/${cap}`}
            aria-current={
              path.startsWith(`${base}/${cap}`) ? "page" : undefined
            }
          >
            {labels[cap] ?? cap}
          </Link>
        ))}
      </nav>
      {data.availability === "available" ? (
        children
      ) : (
        <main>
          <h1>{data.name}</h1>
          <p>This workspace is planned.</p>
        </main>
      )}
    </div>
  );
}
