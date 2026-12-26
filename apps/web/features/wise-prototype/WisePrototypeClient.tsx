"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { experimentTransfer, lessonPath, readTransfer, transferLink, validScene, type ExperimentTransfer } from "@/lib/experiment-transfer";
import { rsaScenes } from "@/features/visual-teaching/scene-registry";
import { api } from "@/lib/api";
import type { Lesson, Progress } from "@/lib/types";
import { useIdentity } from "@/components/identity-context";

declare global {
  interface Window {
    __mountWisePrototype?: (options: {
      storageKey: string;
      initialScreen: string;
      learning: { reviewed: number | null; resume: boolean; title: string };
      screenFromHistory?: () => string | undefined;
      onNavigate?: (screen: string, scene?: number) => boolean | void;
      transfer?: ExperimentTransfer;
      transferApplied?: boolean;
      markTransferApplied?: () => void;
      onStudioTransfer?: (draft: {p: string; q: string; e: string; message: string; bits: string}) => void;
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
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const initialPathRef = useRef(pathname);
  const [error, setError] = useState("");
  const [transferNotice, setTransferNotice] = useState("");

  useEffect(() => {
    let active = true;
    let unmountRuntime: (() => void) | undefined;

    // Determine initial screen from current URL on mount
    const segment = initialPathRef.current.split("/")[3] ?? "";
    const search = new URLSearchParams(window.location.search);
    const initialScreen = segment === "resources" && window.location.hash === "#documentation"
      ? "documentation"
      : segment === "resources" && window.location.hash === "#hardware" ? "hardware"
      : routeMap[segment] ?? "home";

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
        if (!user?.id) throw new Error("Sign in to open your experiments.");
        const account = user.id;
        let incoming: ReturnType<typeof readTransfer>;
        if (initialScreen === "studio" || initialScreen === "sandbox") {
          try {
            incoming = readTransfer(account, initialScreen, search);
          } catch (error) {
            setTransferNotice((error as Error).message);
            return;
          }
        }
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

        const context = incoming?.transfer;
        let resumeScene: string | undefined;
        try {
          const stored = JSON.parse(localStorage.getItem(`cipherlab-teaching-v1:${account}`) ?? "null");
          if (stored?.version === 1 && validScene(stored.scene)) resumeScene = stored.scene;
          else if (stored === null) {
            const legacy = JSON.parse(localStorage.getItem(`cipherlab-wise-unified-v1:${account}`) ?? "null");
            if (legacy?.version === 1 && legacy.lesson?.index > 0) resumeScene = rsaScenes[legacy.lesson.index]?.slug;
          }
        } catch { /* Existing Teaching restoration handles unavailable storage. */ }
        const progress = await Promise.all([api<Lesson[]>("/modules/rsa/lessons"), api<Progress[]>("/progress?domain=cryptography")]).then(([lessons, records]) => {
          const reviewed = new Set(records.filter(record => record.status === "reviewed").map(record => lessons.find(lesson => lesson.id === record.lesson_id)?.slug).filter(validScene));
          return {reviewed: reviewed.size, next: rsaScenes.find(scene => !reviewed.has(scene.slug))?.slug ?? "summary"};
        }).catch(() => ({reviewed: null, next: "start"}));
        if (!active) return;
        const nextScene = resumeScene ?? progress.next;
        const learning = {reviewed: progress.reviewed, resume: Boolean(resumeScene || progress.reviewed), title: rsaScenes.find(scene => scene.slug === nextScene)?.title ?? ""};
        unmountRuntime = window.__mountWisePrototype({
          storageKey: `cipherlab-wise-unified-v1:${account}`,
          initialScreen,
          learning,
          screenFromHistory: () => {
            const path = window.location.pathname.split("/");
            if (path[1] !== "workspace" || path[2] !== "cryptography" || ["teach", "learn"].includes(path[3])) return;
            if (path[3] === "resources" && window.location.hash === "#documentation") return "documentation";
            if (path[3] === "resources" && window.location.hash === "#hardware") return "hardware";
            return routeMap[path[3]] ?? "home";
          },
          transfer: context,
          transferApplied: incoming ? sessionStorage.getItem(incoming.appliedKey) === "1" : false,
          markTransferApplied: incoming ? () => sessionStorage.setItem(incoming.appliedKey, "1") : undefined,
          onStudioTransfer: (draft) => {
            try {
              const next = experimentTransfer(
                {p: draft.p, q: draft.q, e: draft.e, m: draft.message},
                Number(draft.bits), "studio", "sandbox", context?.scene ?? null,
              );
              window.location.href = transferLink(account, next);
            } catch (error) {
              setTransferNotice((error as Error).message);
            }
          },
          onNavigate: (screen, scene) => {
            if (screen === "lab") {
              const slug = scene === undefined ? context?.scene ?? nextScene : rsaScenes[scene]?.slug;
              router.push(slug ? lessonPath(slug) : "/workspace/cryptography/learn");
              return true;
            }
            const nextPath = screenToPath[screen];
            const hash = screen === "documentation" ? "#documentation" : screen === "hardware" ? "#hardware" : "";
            if (nextPath && (window.location.pathname !== nextPath || window.location.hash !== hash)) {
              window.history.pushState(null, "", nextPath + hash);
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
  }, [router, user?.id]);

  if (error) {
    return (
      <main style={{ padding: "24px" }}>
        <p role="alert">{error}</p>
        <a href="/dashboard">Return to Main Dashboard</a>
      </main>
    );
  }

  return (
    <>
      {transferNotice && <p role="alert">{transferNotice} <a href={pathname}>Open saved workspace</a></p>}
      <div ref={rootRef} className="wise-prototype-host" />
    </>
  );
}
