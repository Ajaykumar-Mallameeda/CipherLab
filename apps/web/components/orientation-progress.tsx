"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Lesson, Progress } from "@/lib/types";

type Summary = {
  count: number;
  score: number | null;
  recent: { title: string; slug: string; updated: string }[];
};
const ProgressSummary = createContext<Summary | "unavailable" | undefined>(
  undefined,
);

export function OrientationProgressProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [summary, setSummary] = useState<Summary | "unavailable">();
  useEffect(() => {
    if (!enabled) return;
    let active: AbortController | undefined;
    const refresh = async () => {
      active?.abort();
      const request = new AbortController();
      active = request;
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(10000),
      ]);
      try {
        const [lessons, records] = await Promise.all([
          api<Lesson[]>("/modules/rsa/lessons", { signal }),
          api<Progress[]>("/progress", { signal }),
        ]);
        if (request.signal.aborted) return;
        const byId = new Map(
          lessons
            .filter(({ slug }) => slug !== "orientation")
            .map((lesson) => [lesson.id, lesson]),
        );
        const reviewed = records.filter(
          ({ status, lesson_id }) =>
            status === "reviewed" && byId.has(lesson_id),
        );
        const assessment = lessons.find(({ slug }) => slug === "assessment");
        setSummary({
          count: reviewed.length,
          score:
            records.find(({ lesson_id }) => lesson_id === assessment?.id)
              ?.assessment_score ?? null,
          recent: reviewed
            .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
            .slice(0, 3)
            .map(({ lesson_id, updated_at }) => {
              const lesson = byId.get(lesson_id)!;
              return {
                title: lesson.title,
                slug: lesson.slug,
                updated: updated_at,
              };
            }),
        });
      } catch {
        if (!request.signal.aborted) setSummary("unavailable");
      }
    };
    void refresh();
    window.addEventListener("cipherlab-progress", refresh);
    return () => {
      active?.abort();
      window.removeEventListener("cipherlab-progress", refresh);
    };
  }, [enabled]);
  return (
    <ProgressSummary.Provider value={enabled ? summary : undefined}>
      {children}
    </ProgressSummary.Provider>
  );
}

export function OrientationProgress({ domain }: { domain?: string } = {}) {
  const summary = useContext(ProgressSummary);
  if (summary === "unavailable")
    return <p role="alert">Progress unavailable.</p>;
  if (!summary) return <p role="status">Loading progress…</p>;
  const { count, score, recent } = summary;
  return (
    <div>
      <p>
        {domain ? count + " of 16 scenes reviewed" : count + " / 16 scenes"}
      </p>
      <progress
        max={16}
        value={count}
        aria-label="Orientation scenes reviewed"
      />
      {domain && score !== null && (
        <p>
          Knowledge check: {score}/3{score === 3 ? " · Passed" : ""}
        </p>
      )}
      {domain && recent.length > 0 && (
        <details className="recent-learning">
          <summary>Recent learning activity</summary>
          <div className="stack">
            {recent.map((item) => (
              <Link
                key={item.slug}
                href={"/workspace/" + domain + "/learn/rsa/" + item.slug}
              >
                {item.title} · {item.updated.slice(0, 10)}
              </Link>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
