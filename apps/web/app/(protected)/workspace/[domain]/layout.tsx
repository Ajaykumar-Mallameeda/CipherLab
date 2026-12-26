"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Category, Domain, Module, Lesson } from "@/lib/types";
import {
  OrientationProgress,
  OrientationProgressProvider,
} from "@/components/orientation-progress";
import { SessionHeader } from "@/components/session-header";
import { useIdentity } from "@/components/identity-context";
import { glossary } from "@/lib/glossary";
import { loadNotebook } from "@/lib/notebook";
import { WisePrototypeClient } from "@/features/wise-prototype/WisePrototypeClient";
import { VisualTeachingWorkspace } from "@/features/visual-teaching/VisualTeachingWorkspace";
import {
  scenarios,
  studioPresets,
} from "../../../../../../packages/crypto-education/scenarios";
const labels: Record<string, string> = {
  learn: "Learning Paths",
  studio: "Experiment Studio",
  playground: "Security Playground",
  sandbox: "Sandbox",
  challenges: "Challenges",
  notebook: "Experiment Notebook",
  resources: "Resources",
};
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { domain } = useParams<{ domain: string }>();
  const path = usePathname();
  const user = useIdentity();
  const [data, setData] = useState<Domain>();
  const [error, setError] = useState("");
  const [searchUnavailable, setSearchUnavailable] = useState(false);
  const [compact, setCompact] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<{ title: string; href: string }[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [query, setQuery] = useState("");
  const [notebookEntries, setNotebookEntries] = useState<
    { title: string; href: string }[]
  >([]);
  const [teach, setTeach] = useState(false);
  const [hideMath, setHideMath] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchTrigger = useRef<HTMLElement>(null);
  const closeNavigation = useRef<HTMLButtonElement>(null);

  function dismissNavigation() {
    if (!mobile) return;
    setMobile(false);
    document.getElementById("workspace-menu")?.focus();
  }

  useEffect(() => {
    if (mobile) closeNavigation.current?.focus();
  }, [mobile]);
  useEffect(() => {
    if (!teach) return;
    const keydown = (event: KeyboardEvent) => {
      if (dialog.current?.open) return;
      if (event.key === "Escape") setTeach(false);
      if (
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        !(
          event.target instanceof Element &&
          event.target.closest(
            "input, textarea, select, [role=button], [contenteditable=true]",
          )
        )
      ) {
        const control = document.querySelector<HTMLButtonElement>(
          `[data-teach-step="${event.key === "ArrowLeft" ? "previous" : "next"}"]`,
        );
        if (control && !control.disabled) {
          event.preventDefault();
          control.click();
        }
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [teach]);
  const openSearch = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    searchTrigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog.current.showModal();
    searchInput.current?.focus();
    if (domain === "cryptography")
      loadNotebook()
        .then(({ book }) =>
          setNotebookEntries(
            book.records.map((record) => ({
              title: record.title,
              href: `/workspace/${domain}/${record.type}?record=${record.id}`,
            })),
          ),
        )
        .catch(() => setNotebookEntries([]));
  }, [domain]);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [openSearch]);
  useEffect(() => {
    if (domain === "cryptography") return;
    api<Domain>(`/domains/${encodeURIComponent(domain)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [domain]);
  useEffect(() => {
    if (domain === "cryptography") return;
    Promise.all([
      api<Category[]>(`/domains/${domain}/categories`),
      api<Module[]>(`/modules?domain=${domain}`),
      api<Domain[]>("/domains"),
    ])
      .then(async ([categories, modules, domains]) => {
        setCompact(localStorage.getItem("cipherlab-compact") === "true");
        setCategories(categories);
        setModules(modules);
        setDomains(domains);
        const lists = await Promise.all(
          modules.map(async (module) =>
            (await api<Lesson[]>(`/modules/${module.slug}/lessons`)).map(
              (lesson) => ({
                title: lesson.title,
                href: `/workspace/${domain}/learn/${module.slug}/${lesson.slug}`,
              }),
            ),
          ),
        );
        setLessons(lists.flat());
      })
      .catch(() => setSearchUnavailable(true));
  }, [domain]);
  if (domain === "cryptography") {
    if (path === "/workspace/cryptography/teach" || /^\/workspace\/cryptography\/learn(?:\/|$)/.test(path)) {
      return <VisualTeachingWorkspace key={user?.id} />;
    }
    return <WisePrototypeClient key={user?.id} />;
  }
  const base = `/workspace/${domain}`;
  if (error)
    return (
      <main>
        <p role="alert">{error}</p>
        <Link href="/dashboard">Return to Main Dashboard</Link>
      </main>
    );
  if (!data)
    return (
      <main>
        <p role="status">Loading domain…</p>
      </main>
    );
  return (
    <OrientationProgressProvider enabled={domain === "cryptography"}>
      <div
        className={`workspace ${compact ? "compact" : ""} ${teach ? "workspace-teach" : ""}`}
      >
        {mobile && !teach && (
          <button
            className="workspace-scrim"
            aria-label="Dismiss navigation"
            tabIndex={-1}
            onClick={dismissNavigation}
          />
        )}
        <nav
          id="workspace-navigation"
          className={`nav ${mobile ? "nav-open" : ""}`}
          aria-label={`${data.name} workspace`}
          onKeyDown={(event) => {
            if (event.key === "Escape") dismissNavigation();
          }}
        >
          <div className="workspace-rail-head">
            <Link
              href={base}
              className="rail-brand"
              aria-label="CipherLab workspace dashboard"
              onClick={dismissNavigation}
            >
              CipherLab
            </Link>
            <button
              ref={closeNavigation}
              className="ghost sidebar-close"
              aria-label="Close navigation"
              onClick={dismissNavigation}
            >
              Close
            </button>
          </div>
          <button
            className="ghost sidebar-toggle"
            aria-label={compact ? "Expand navigation" : "Collapse navigation"}
            onClick={() => {
              setCompact(!compact);
              localStorage.setItem("cipherlab-compact", String(!compact));
            }}
          >
            ☰ <span>{compact ? "Expand" : "Collapse"}</span>
          </button>
          <details open className="nav-group">
            <summary>Workspace</summary>
            <Link
              href={base}
              title="Dashboard"
              aria-label="Dashboard"
              onClick={dismissNavigation}
              aria-current={path === base ? "page" : undefined}
            >
              ▦ <span>Dashboard</span>
            </Link>
            {data.capabilities
              .filter((cap) => cap !== "resources")
              .map((cap) => (
                <Link
                  key={cap}
                  title={labels[cap] ?? cap}
                  aria-label={labels[cap] ?? cap}
                  onClick={dismissNavigation}
                  href={`${base}/${cap}`}
                  aria-current={
                    path.startsWith(`${base}/${cap}`) ? "page" : undefined
                  }
                >
                  {
                    (
                      {
                        learn: "▤",
                        studio: "◫",
                        playground: "◇",
                        sandbox: "⌘",
                        challenges: "✓",
                        notebook: "▧",
                      } as Record<string, string>
                    )[cap]
                  }{" "}
                  <span>{labels[cap] ?? cap}</span>
                </Link>
              ))}
          </details>
          <details open className="nav-group">
            <summary>{data.name}</summary>
            {domain === "cryptography" && (
              <>
                <Link
                  href={`${base}/learn/rsa/orientation`}
                  title="RSA"
                  onClick={dismissNavigation}
                >
                  ∑ <span>RSA</span>
                </Link>
                <Link
                  title="PKI and certificate trust"
                  href={`${base}/pki`}
                  onClick={dismissNavigation}
                >
                  ◉ <span>PKI and certificate trust</span>
                </Link>
              </>
            )}
          </details>
          <details className="nav-group nav-categories">
            <summary>Curriculum categories</summary>
            {categories.map((category) => (
              <div key={category.id} className="nav-category">
                <Link
                  href={`${base}/learn`}
                  title={category.name}
                  onClick={dismissNavigation}
                >
                  › <span>{category.name}</span>
                </Link>
                {modules
                  .filter((module) => module.category_id === category.id)
                  .map((module) => (
                    <Link
                      key={module.id}
                      href={
                        lessons.find(
                          (item) =>
                            item.href ===
                            `${base}/learn/${module.slug}/orientation`,
                        )?.href ??
                        lessons.find((item) =>
                          item.href.startsWith(`${base}/learn/${module.slug}/`),
                        )?.href ??
                        `${base}/learn`
                      }
                      title={module.name}
                      onClick={dismissNavigation}
                    >
                      ∑ <span>{module.name}</span>
                    </Link>
                  ))}
              </div>
            ))}
          </details>
          <details open className="nav-group">
            <summary>Resources</summary>
            {[
              ["glossary", "Glossary", "A"],
              ["documentation", "Documentation", "?"],
              ["hardware", "Hardware availability", "▣"],
            ].map(([id, label, icon]) => (
              <Link
                key={id}
                href={`${base}/resources#${id}`}
                title={label}
                onClick={dismissNavigation}
              >
                {icon} <span>{label}</span>
              </Link>
            ))}
            <Link href="/settings" title="Settings" onClick={dismissNavigation}>
              ⚙ <span>Settings</span>
            </Link>
          </details>
          <Link
            className="return-link"
            href="/dashboard"
            aria-label="Return to Main Dashboard"
            title="Return to Main Dashboard"
            onClick={dismissNavigation}
          >
            ← <span>Return to Main Dashboard</span>
          </Link>
          {domain === "cryptography" && (
            <div className="nav-progress">
              <OrientationProgress />
            </div>
          )}
        </nav>
        <div
          className={`workspace-content ${teach && hideMath ? "teach-hide-math" : ""}`}
        >
          {user && (
            <SessionHeader
              user={user}
              controls={{
                navigationOpen: mobile,
                teaching: teach,
                hideMath,
                toggleNavigation: () =>
                  mobile ? dismissNavigation() : setMobile(true),
                openSearch,
                toggleTeach: () => setTeach((value) => !value),
                toggleMath: () => setHideMath((value) => !value),
              }}
            />
          )}
          {data.availability === "available" ? (
            <>{children}</>
          ) : (
            <main>
              <h1>{data.name}</h1>
              <p>This workspace is planned.</p>
            </main>
          )}
        </div>
        <dialog
          ref={dialog}
          className="search-dialog"
          aria-label="Search CipherLab"
          onClose={() => {
            setQuery("");
            searchTrigger.current?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              dialog.current?.close();
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              const links = Array.from(
                dialog.current?.querySelectorAll<HTMLAnchorElement>(
                  ".search-results a",
                ) ?? [],
              );
              if (!links.length) return;
              event.preventDefault();
              const index = links.indexOf(
                document.activeElement as HTMLAnchorElement,
              );
              const direction = event.key === "ArrowDown" ? 1 : -1;
              links[
                index < 0
                  ? direction === 1
                    ? 0
                    : links.length - 1
                  : (index + direction + links.length) % links.length
              ]?.focus();
            }
            if (
              event.key === "Enter" &&
              event.target instanceof HTMLInputElement
            ) {
              event.preventDefault();
              dialog.current
                ?.querySelector<HTMLAnchorElement>(".search-results a")
                ?.click();
            }
          }}
        >
          <div className="row">
            <h2>Search CipherLab</h2>
            <button onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <label>
            Search pages, lessons, concepts and presets
            <input
              ref={searchInput}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
          </label>
          {searchUnavailable && (
            <p role="status">Some curriculum results are unavailable.</p>
          )}
          <div className="search-results">
            {[
              { title: "Main Dashboard", href: "/dashboard" },
              ...domains
                .filter((d) => d.availability === "available")
                .map((d) => ({ title: d.name, href: `/workspace/${d.slug}` })),
              { title: "Dashboard", href: base },
              { title: "Learning Paths", href: `${base}/learn` },
              ...categories.map((c) => ({
                title: c.name,
                href: `${base}/learn`,
              })),
              ...modules.map((module) => ({
                title: module.name,
                href: `${base}/learn`,
              })),
              ...lessons.map((item) => ({ ...item, kind: "Lesson" })),
              ...notebookEntries.map((item) => ({ ...item, kind: "Record" })),
              ...Object.entries(labels)
                .filter(([key]) => key !== "learn")
                .map(([key, label]) => ({
                  title: label,
                  href: `${base}/${key}`,
                })),
              { title: "PKI and certificate trust", href: `${base}/pki` },
              { title: "Glossary", href: `${base}/resources#glossary` },
              {
                title: "Documentation",
                href: `${base}/resources#documentation`,
              },
              ...(domain === "cryptography"
                ? [
                    ...glossary.map(([title], index) => ({
                      title,
                      href: `${base}/resources#concept-${index}`,
                      kind: "Concept",
                    })),
                    ...scenarios.map(([id, title]) => ({
                      title,
                      href: `${base}/playground?scenario=${id}`,
                    })),
                    ...studioPresets.map(([id, title]) => ({
                      title,
                      href: `${base}/studio?preset=${id}`,
                      kind: "Preset",
                    })),
                    ...[
                      "Construct a valid RSA key pair",
                      "Recover an encrypted message",
                      "Diagnose a certificate trust failure",
                      "Predict modified transmission",
                    ].map((title) => ({ title, href: `${base}/challenges` })),
                    ...[
                      ["Direct Alice–Bob communication", "direct"],
                      ["Relay-based communication", "relay"],
                      ["Communication with an observer", "observe"],
                    ].map(([title, id]) => ({
                      title,
                      href: `${base}/sandbox?preset=${id}`,
                    })),
                    {
                      title: "Hardware availability",
                      href: `${base}/resources#hardware`,
                    },
                    { title: "Settings", href: "/settings" },
                  ]
                : []),
            ]
              .filter((item) =>
                item.title.toLowerCase().includes(query.toLowerCase()),
              )
              .map((item) => (
                <Link
                  key={`${item.title}-${item.href}`}
                  href={item.href}
                  onClick={() => dialog.current?.close()}
                >
                  {item.title}
                  <small aria-hidden="true">
                    {"kind" in item ? String(item.kind) : "Page"}
                  </small>
                </Link>
              ))}
          </div>
        </dialog>
      </div>
    </OrientationProgressProvider>
  );
}
