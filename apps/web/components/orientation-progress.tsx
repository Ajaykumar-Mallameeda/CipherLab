"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Lesson, Progress } from "@/lib/types";

export function OrientationProgress() {
  const [count, setCount] = useState<number>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const refresh = () =>
      Promise.all([
        api<Lesson[]>("/modules/rsa/lessons"),
        api<Progress[]>("/progress"),
      ])
        .then(([lessons, records]) => {
          const ids = lessons
            .filter((lesson) => ["start", "actors"].includes(lesson.slug))
            .map((lesson) => lesson.id);
          setCount(
            records.filter(
              (record) =>
                record.status === "reviewed" && ids.includes(record.lesson_id),
            ).length,
          );
        })
        .catch(() => setError(true));
    void refresh();
    window.addEventListener("cipherlab-progress", refresh);
    return () => window.removeEventListener("cipherlab-progress", refresh);
  }, []);
  return (
    <div>
      {error ? (
        <p role="alert">Progress unavailable.</p>
      ) : count === undefined ? (
        <p role="status">Loading progress…</p>
      ) : (
        <>
          <p>{count} of 16 scenes reviewed</p>
          <progress
            max={16}
            value={count}
            aria-label="Orientation scenes reviewed"
          />
        </>
      )}
    </div>
  );
}
