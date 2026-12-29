"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Identity, Lesson, Progress } from "@/lib/types";
const themeKey = "cipherlab-theme";
function subscribe(callback: () => void) {
  window.addEventListener(themeKey, callback);
  return () => window.removeEventListener(themeKey, callback);
}
function readTheme() {
  return localStorage.getItem(themeKey) === "dark" ? "dark" : "light";
}
export default function Settings() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "light");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function resetLearning() {
    if (!window.confirm("Reset your RSA lesson reviews and lesson draft?"))
      return;
    setBusy(true);
    let reset = 0;
    try {
      const [user, lessons, records] = await Promise.all([
        api<Identity>("/auth/me"),
        api<Lesson[]>("/modules/rsa/lessons"),
        api<Progress[]>("/progress"),
      ]);
      const ids = new Set(
        lessons
          .filter((lesson) => lesson.slug !== "orientation")
          .map((lesson) => lesson.id),
      );
      for (const record of records.filter(
        (record) => record.status === "reviewed" && ids.has(record.lesson_id),
      )) {
        await api(`/progress/${record.lesson_id}`, {
          method: "PUT",
          body: JSON.stringify({ status: "started" }),
        });
        reset++;
      }
      localStorage.removeItem(`cipherlab-draft-v1:${user.id}:lesson`);
      localStorage.removeItem(`cipherlab-lesson-snapshot-v1:${user.id}`);
      setStatus(`${reset} lesson reviews reset.`);
      window.dispatchEvent(new Event("cipherlab-progress"));
    } catch (cause) {
      setStatus(`${reset} lesson reviews reset. ${(cause as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  function change(value: string) {
    document.documentElement.dataset.theme = value;
    localStorage.setItem(themeKey, value);
    window.dispatchEvent(new Event(themeKey));
  }
  return (
    <main className="stack">
      <h1>Settings</h1>
      <section className="panel">
        <h2>Appearance</h2>
        <label className="stack">
          Color theme
          <select value={theme} onChange={(e) => change(e.target.value)}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </section>
      <section className="panel stack">
        <h2>Learning progress</h2>
        <p>Reset your RSA lesson reviews and current lesson inputs.</p>
        <button disabled={busy} onClick={resetLearning}>
          Reset learning
        </button>
        <p role="status">{status}</p>
      </section>
      {process.env.NODE_ENV === "development" && (
        <Link href="/settings/components">Component preview</Link>
      )}
    </main>
  );
}
