"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Domain } from "@/lib/types";
export default function Dashboard() {
  const [domains, setDomains] = useState<Domain[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    api<Domain[]>("/domains")
      .then(setDomains)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <main className="domain-home">
      <h1>Choose your workspace</h1>
      <p className="domain-intro">
        Learn the foundations of cybersecurity, explore guided learning paths
        and practice with virtual experiments. Choose a domain to open its
        dedicated workspace.
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!domains && !error && <p role="status">Loading domains…</p>}
      <div className="domain-grid">
        {domains?.map((domain) => (
          <article
            className={`panel domain-card ${domain.availability}`}
            key={domain.id}
          >
            <h2>{domain.name}</h2>
            <p>{domain.description}</p>
            {domain.availability === "available" ? (
              <Link
                className="button primary"
                href={`/workspace/${domain.slug}`}
              >
                Open {domain.name}
              </Link>
            ) : (
              <span className="muted">Planned</span>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
