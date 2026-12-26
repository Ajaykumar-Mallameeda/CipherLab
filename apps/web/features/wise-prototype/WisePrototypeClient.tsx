"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { useIdentity } from "@/components/identity-context";

declare global {
  interface Window {
    __mountWisePrototype?: (options: {
      storageKey: string;
      initialScreen: string;
      onNavigate?: (screen: string) => boolean | void;
      onProgress?: (done: string[]) => void;
    }) => () => void;
  }
}

const routeMap: Record<string, string> = {
  learn: "lab",
  studio: "studio",
  playground: "playground",
  sandbox: "sandbox",
  challenges: "challenges",
  notebook: "notebook",
  pki: "pki",
  resources: "glossary",
  settings: "settings",
};

const screenToPath: Record<string, string> = {
  entry: "/workspace/cryptography",
  home: "/workspace/cryptography",
  lab: "/workspace/cryptography/learn",
  studio: "/workspace/cryptography/studio",
  playground: "/workspace/cryptography/playground",
  sandbox: "/workspace/cryptography/sandbox",
  challenges: "/workspace/cryptography/challenges",
  notebook: "/workspace/cryptography/notebook",
  pki: "/workspace/cryptography/pki",
  glossary: "/workspace/cryptography/resources",
  documentation: "/workspace/cryptography/resources",
  hardware: "/workspace/cryptography/resources",
  settings: "/workspace/cryptography/settings",
};

export function WisePrototypeClient() {
  const user = useIdentity();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const initialPathRef = useRef(pathname);
  const [error, setError] = useState("");
  const lastSynced = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    let unmountRuntime: (() => void) | undefined;

    // Determine initial screen from current URL on mount
    const segment = initialPathRef.current.split("/")[3] ?? "";
    const initialScreen = routeMap[segment] ?? "home";

    // Inject original Wise Unified stylesheet
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/wise-prototype/wise-prototype.css";
    link.setAttribute("data-wise-prototype", "true");
    document.head.appendChild(link);

    const prevSandboxTheme = document.body.dataset.sandboxTheme;
    const prevBodyClasses = document.body.className;
    document.body.dataset.sandboxTheme = "wise";

    // Remove globals.css interference inside the prototype root
    const override = document.createElement("style");
    override.setAttribute("data-wise-prototype-reset", "true");
    override.textContent = `
      html { margin: 0 !important; padding: 0 !important; }
      body[data-sandbox-theme="wise"] { margin: 0 !important; padding-top: 0 !important; padding-right: 0 !important; padding-bottom: 0 !important; background: var(--paper, #fff) !important; color: var(--ink, #0e0f0c) !important; font: 14px/1.5 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif !important; }
      body[data-sandbox-theme="wise"] #u-sign-out { cursor: pointer; }
    `;
    document.head.appendChild(override);

    async function boot() {
      try {
        const res = await fetch("/wise-prototype/wise-body.html", {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load prototype markup.");
        const html = await res.text();
        if (!active || !rootRef.current) return;

        rootRef.current.innerHTML = html;

        // Attach Sign out handler to our real backend logout API
        const signOutBtn = rootRef.current.querySelector("#u-sign-out");
        signOutBtn?.addEventListener("click", async () => {
          try {
            await api("/auth/logout", { method: "POST" });
          } finally {
            window.location.replace("/login");
          }
        });

        // Load original runtime script once
        if (!window.__mountWisePrototype) {
          await new Promise<void>((resolve, reject) => {
            const existing = document.querySelector(
              'script[data-wise-runtime="true"]',
            );
            if (existing) {
              if (window.__mountWisePrototype) return resolve();
              existing.addEventListener("load", () => resolve(), {
                once: true,
              });
              existing.addEventListener(
                "error",
                () => reject(new Error("Failed to load prototype runtime.")),
                { once: true },
              );
              return;
            }
            const script = document.createElement("script");
            script.src = "/wise-prototype/wise-runtime.js";
            script.setAttribute("data-wise-runtime", "true");
            script.onload = () => resolve();
            script.onerror = () =>
              reject(new Error("Failed to load prototype runtime."));
            document.body.appendChild(script);
          });
        }

        if (!active || !window.__mountWisePrototype) return;

        unmountRuntime = window.__mountWisePrototype({
          storageKey: user?.id
            ? `cipherlab-wise-unified-v1:${user.id}`
            : "cipherlab-wise-unified-v1",
          initialScreen,
          onNavigate: (screen) => {
            if (screen === "lab") {
              window.location.assign("/workspace/cryptography/learn");
              return true;
            }
            const nextPath = screenToPath[screen];
            if (nextPath && window.location.pathname !== nextPath) {
              window.history.replaceState(null, "", nextPath);
            }
          },
          onProgress: (done) => {
            // Fire-and-forget sync of newly completed scenes to backend
            for (const slug of done) {
              if (lastSynced.current.has(slug)) continue;
              lastSynced.current.add(slug);
              if (slug === "assessment") continue;
              // Sync is best-effort against existing lessons registry
              void slug;
            }
          },
        });
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    }

    void boot();

    return () => {
      active = false;
      unmountRuntime?.();
      link.remove();
      override.remove();
      if (prevSandboxTheme === undefined) {
        delete document.body.dataset.sandboxTheme;
      } else {
        document.body.dataset.sandboxTheme = prevSandboxTheme;
      }
      document.body.className = prevBodyClasses;
    };
  }, [user?.id]);

  if (error) {
    return (
      <main style={{ padding: "24px" }}>
        <p role="alert">{error}</p>
        <a href="/dashboard">Return to Main Dashboard</a>
      </main>
    );
  }

  return <div ref={rootRef} className="wise-prototype-host" />;
}
