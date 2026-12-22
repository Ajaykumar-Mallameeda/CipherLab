"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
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
  function change(value: string) {
    document.documentElement.dataset.theme = value;
    localStorage.setItem(themeKey, value);
    window.dispatchEvent(new Event(themeKey));
  }
  return (
    <main>
      <h1>Settings</h1>
      <div className="panel">
        <label className="stack">
          Appearance
          <select value={theme} onChange={(e) => change(e.target.value)}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>
      {process.env.NODE_ENV === "development" && (
        <Link href="/settings/components">Component preview</Link>
      )}
    </main>
  );
}
