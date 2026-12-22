"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import type { Identity } from "@/lib/types";
import { ThemeButton } from "./theme-button";
export function SessionHeader({ user }: { user: Identity }) {
  const [error, setError] = useState("");
  const path = usePathname();
  const workspace = path.startsWith("/workspace/");
  const section = path.split("/")[3];
  const context =
    (
      {
        learn: "Learning Paths",
        studio: "Experiment Studio",
        playground: "Security Playground",
        sandbox: "Sandbox",
        challenges: "Challenges",
        notebook: "Experiment Notebook",
        resources: "Resources",
      } as Record<string, string>
    )[section] ?? "Dashboard";
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      window.location.replace("/login");
    } catch (e) {
      setError(String(e));
    }
  }
  return (
    <header className={`header ${workspace ? "workspace-header" : ""}`}>
      <Link href="/dashboard" className="brand">
        CipherLab
      </Link>
      {workspace && (
        <div className="header-context">
          <button
            className="mobile-nav"
            aria-controls="workspace-navigation"
            onClick={() =>
              window.dispatchEvent(new Event("cipherlab-navigation"))
            }
          >
            ☰ Navigation
          </button>
          <span>{context}</span>
        </div>
      )}
      <div className="row">
        {!workspace && (
          <span className="session-name">{user.display_name}</span>
        )}
        {workspace && (
          <button
            className="ghost"
            onClick={() => window.dispatchEvent(new Event("cipherlab-search"))}
          >
            Search
          </button>
        )}
        <ThemeButton />
        {!workspace && <Link href="/settings">Settings</Link>}
        {workspace && <span className="virtual">Virtual lab</span>}
        <button onClick={logout}>Sign out</button>
        {error && <p role="alert">{error}</p>}
      </div>
    </header>
  );
}
