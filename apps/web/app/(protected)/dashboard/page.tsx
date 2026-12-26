"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Domain, Progress } from "@/lib/types";
import { DomainIcon, DomainVisual } from "@/components/domain-visuals";

export default function Dashboard() {
  const router = useRouter();
  const [domains, setDomains] = useState<Domain[]>();
  const [activeSlug, setActiveSlug] = useState<string>("cryptography");
  const [cryptoReviewed, setCryptoReviewed] = useState<number>(0);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Domain[]>("/domains")
      .then((list) => {
        setDomains(list);
        const firstAvailable =
          list.find((d) => d.availability === "available") ?? list[0];
        if (firstAvailable) setActiveSlug(firstAvailable.slug);
      })
      .catch((e) => setError((e as Error).message));

    api<Progress[]>("/progress?domain=cryptography")
      .then((records) => {
        setCryptoReviewed(
          records.filter((r) => r.status === "reviewed").length,
        );
      })
      .catch(() => {
        setCryptoReviewed(0);
      });
  }, []);

  const active =
    domains?.find((d) => d.slug === activeSlug) ?? domains?.[0] ?? undefined;

  function onListKeyDown(event: React.KeyboardEvent, index: number) {
    if (!domains?.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = domains[(index + 1) % domains.length];
      setActiveSlug(next.slug);
      document.getElementById(`domain-item-${next.slug}`)?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = domains[(index - 1 + domains.length) % domains.length];
      setActiveSlug(prev.slug);
      document.getElementById(`domain-item-${prev.slug}`)?.focus();
    }
  }

  return (
    <main className="p1f-page">
      <div className="p1f-container">
        <header className="p1f-explorer-header">
          <p className="p1f-eyebrow">CipherLab</p>
          <h1>What will you explore?</h1>
          <p>Select a cybersecurity domain to open its dedicated workspace.</p>
        </header>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!domains && !error && <p role="status">Loading domains…</p>}

        {domains && active && (
          <>
            <div className="p1f-explorer-grid">
              <div
                className="p1f-domain-list"
                role="listbox"
                aria-label="Cybersecurity domains"
              >
                {domains.map((domain, index) => {
                  const isActive = domain.slug === active.slug;
                  const isAvailable = domain.availability === "available";
                  return (
                    <button
                      key={domain.id}
                      id={`domain-item-${domain.slug}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      data-active={isActive}
                      className="p1f-domain-row"
                      onMouseEnter={() => setActiveSlug(domain.slug)}
                      onFocus={() => setActiveSlug(domain.slug)}
                      onKeyDown={(e) => onListKeyDown(e, index)}
                      onClick={() => {
                        setActiveSlug(domain.slug);
                        if (isAvailable) {
                          router.push(`/workspace/${domain.slug}`);
                        }
                      }}
                    >
                      <span className="p1f-domain-row-left">
                        <span className="p1f-domain-icon">
                          <DomainIcon slug={domain.slug} />
                        </span>
                        <span>
                          <span className="p1f-domain-name">{domain.name}</span>
                          <span className="p1f-domain-status">
                            {isAvailable ? "Available" : "Planned"}
                          </span>
                        </span>
                      </span>
                      <span className="p1f-domain-chevron" aria-hidden="true">
                        ›
                      </span>
                    </button>
                  );
                })}
              </div>

              <section
                className="p1f-visual-stage"
                aria-live="polite"
                aria-label={`${active.name} preview`}
              >
                <div className="p1f-visual-svg-wrap">
                  <DomainVisual slug={active.slug} />
                </div>
                <div className="p1f-visual-meta">
                  <h2 className="p1f-visual-title">{active.name}</h2>
                  <p className="p1f-visual-desc">{active.description}</p>
                  <div className="p1f-visual-foot">
                    <span
                      className={`p1f-pill ${active.availability === "available" ? "available" : ""}`}
                    >
                      {active.availability === "available"
                        ? "Available workspace"
                        : "Planned domain"}
                    </span>
                    {active.slug === "cryptography" && (
                      <span className="p1f-progress-line">
                        {Math.min(cryptoReviewed, 16)} / 16 scenes reviewed
                      </span>
                    )}
                  </div>
                  {active.availability === "available" ? (
                    <div style={{ marginTop: "10px" }}>
                      <Link
                        className="p1f-enter-btn"
                        href={`/workspace/${active.slug}`}
                      >
                        Open {active.name} →
                      </Link>
                    </div>
                  ) : (
                    <p
                      className="p1f-progress-line"
                      style={{ marginTop: "10px" }}
                    >
                      Planned for a future curriculum phase. No simulated
                      progress shown.
                    </p>
                  )}
                </div>
              </section>
            </div>
            <p className="p1f-explorer-foot">
              Hover, focus, or click a domain to preview its workspace.
              Switching domains always returns here without signing out.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
