"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import type { Identity } from "@/lib/types";
import { ThemeButton } from "./theme-button";
export function SessionHeader({
  user,
  controls,
}: {
  user: Identity;
  controls?: {
    navigationOpen: boolean;
    teaching: boolean;
    hideMath: boolean;
    toggleNavigation: () => void;
    openSearch: () => void;
    toggleTeach: () => void;
    toggleMath: () => void;
  };
}) {
  const [error, setError] = useState("");
  const path = usePathname();
  const workspace = Boolean(controls);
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
        pki: "PKI and certificate trust",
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
  if (!controls && path.startsWith("/workspace/")) return null;
  return (
    <header className={`header ${workspace ? "workspace-header" : ""}`}>
      {controls ? (
        <div className="header-context">
          {!controls.teaching && (
            <button
              id="workspace-menu"
              className="ghost mobile-nav"
              aria-label="Open Navigation"
              aria-controls="workspace-navigation"
              aria-expanded={controls.navigationOpen}
              onClick={controls.toggleNavigation}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
          <Link
            href="/dashboard"
            className="brand workspace-brand"
            aria-label="Cipher Lab, main dashboard"
          >
            <span className="workspace-brandmark">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9M8 5.25l8 4.5" />
              </svg>
            </span>
            Cipher Lab
          </Link>
          <span className="workspace-context">{context}</span>
        </div>
      ) : (
        <Link href="/dashboard" className="brand">
          CipherLab
        </Link>
      )}
      <div className="row">
        {!workspace && (
          <span className="session-name">{user.display_name}</span>
        )}
        {controls && !controls.teaching && (
          <button className="ghost" onClick={controls.openSearch}>
            Search
          </button>
        )}
        {!controls?.teaching && <ThemeButton />}
        {controls?.teaching && (
          <>
            <button className="ghost" onClick={controls.toggleMath}>
              {controls.hideMath ? "Show math" : "Hide math"}
            </button>
            <button className="ghost" onClick={controls.toggleTeach}>
              Exit Teach
            </button>
          </>
        )}
        {controls &&
          !controls.teaching &&
          ["learn", "studio", "playground", "sandbox"].includes(section) && (
            <button className="ghost" onClick={controls.toggleTeach}>
              Teach
            </button>
          )}
        {!workspace && <Link href="/settings">Settings</Link>}
        {workspace && <span className="virtual">Virtual lab</span>}
        <button onClick={logout}>Sign out</button>
        {error && <p role="alert">{error}</p>}
      </div>
    </header>
  );
}
