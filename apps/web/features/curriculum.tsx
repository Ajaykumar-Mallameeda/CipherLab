"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Category, Module, Lesson, Progress } from "@/lib/types";
import { Orientation } from "./orientation";
export function Curriculum({ domain }: { domain: string }) {
  const [data, setData] = useState<{
    categories: Category[];
    modules: Module[];
  }>();
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api<Category[]>(`/domains/${domain}/categories`),
      api<Module[]>(`/modules?domain=${encodeURIComponent(domain)}`),
    ])
      .then(([categories, modules]) => setData({ categories, modules }))
      .catch((e) => setError(e.message));
  }, [domain]);
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading curriculum…</p>}
      {data?.categories.map((category) => (
        <section className="panel stack" key={category.id}>
          <h2>{category.name}</h2>
          {data.modules
            .filter((m) => m.category_id === category.id)
            .map((m) => (
              <ModuleCard key={m.id} module={m} domain={domain} />
            ))}
          {!data.modules.some((m) => m.category_id === category.id) && (
            <p>Curriculum planned.</p>
          )}
        </section>
      ))}
    </>
  );
}
function ModuleCard({ module, domain }: { module: Module; domain: string }) {
  const [lessons, setLessons] = useState<Lesson[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    api<Lesson[]>(`/modules/${module.slug}/lessons`)
      .then(setLessons)
      .catch((e) => setError(e.message));
  }, [module.slug]);
  return (
    <article>
      <h3 className="font-bold text-xl">{module.name}</h3>
      <p>{module.description}</p>
      <p>
        {module.scene_count} source scenes
        {module.slug === "rsa"
          ? " · Guided RSA operations"
          : " · Curriculum planned"}
      </p>
      {error && <p role="alert">{error}</p>}
      {lessons?.map((lesson) => (
        <Link
          key={lesson.id}
          className="button primary"
          href={`/workspace/${domain}/learn/${module.slug}/${lesson.slug}`}
        >
          {lesson.title}
        </Link>
      ))}
    </article>
  );
}
export function LessonView({
  domain,
  module,
  lesson,
}: {
  domain: string;
  module: string;
  lesson: string;
}) {
  const [data, setData] = useState<Lesson>();
  const [progress, setProgress] = useState<Progress>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sceneData, setSceneData] = useState<{
    lessons: Lesson[];
    records: Progress[];
  }>();
  useEffect(() => {
    Promise.all([
      api<Module[]>(`/modules?domain=${encodeURIComponent(domain)}`),
      api<Lesson[]>(`/modules/${module}/lessons`),
      api<Progress[]>("/progress"),
    ])
      .then(([modules, lessons, records]) => {
        const found = lessons.find((l) => l.slug === lesson);
        if (!found || !modules.some((m) => m.slug === module))
          throw new Error("Lesson not found");
        setData(found);
        setSceneData({ lessons, records });
        setProgress(records.find((p) => p.lesson_id === found.id));
      })
      .catch((e) => setError(e.message));
  }, [domain, module, lesson]);
  if (
    sceneData &&
    module === "rsa" &&
    [
      "orientation",
      "start",
      "actors",
      "primes",
      "modulus",
      "totient",
      "exponent",
      "inverse",
      "keys",
      "share",
      "encrypt",
      "send",
      "decrypt",
      "authority",
      "trust",
      "assessment",
      "summary",
    ].includes(lesson)
  )
    return (
      <Orientation
        lessons={sceneData.lessons}
        records={sceneData.records}
        initial={lesson}
        domain={domain}
      />
    );
  async function save() {
    if (!data) return;
    setBusy(true);
    try {
      setProgress(
        await api<Progress>(`/progress/${data.id}`, {
          method: "PUT",
          body: JSON.stringify({ status: "reviewed" }),
        }),
      );
      setError("");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="stack">
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading lesson…</p>}
      {data && (
        <>
          <h1>{data.title}</h1>
          <section className="panel stack">
            <p>
              This foundation exposes source lesson metadata. Interactive
              content migration is planned.
            </p>
            <p role="status">Progress: {progress?.status ?? "Not started"}</p>
            <button className="primary" disabled={busy} onClick={save}>
              Mark metadata reviewed
            </button>
          </section>
        </>
      )}
    </main>
  );
}
