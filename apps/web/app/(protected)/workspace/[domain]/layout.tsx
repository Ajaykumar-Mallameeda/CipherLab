"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Category, Domain, Module, Lesson } from "@/lib/types";
import { OrientationProgress } from "@/components/orientation-progress";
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
  const [data, setData] = useState<Domain>();
  const [error, setError] = useState("");
  const [compact, setCompact] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<{ title: string; href: string }[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", listener);
    const openSearch = () => {
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    const toggleNavigation = () => setMobile((value) => !value);
    window.addEventListener("cipherlab-search", openSearch);
    window.addEventListener("cipherlab-navigation", toggleNavigation);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("cipherlab-search", openSearch);
      window.removeEventListener("cipherlab-navigation", toggleNavigation);
    };
  }, []);
  useEffect(() => {
    api<Domain>(`/domains/${encodeURIComponent(domain)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [domain]);
  useEffect(() => {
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
      .catch((e) => setError(e.message));
  }, [domain]);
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
    <div className={`workspace ${compact ? "compact" : ""}`}>
      <nav
        id="workspace-navigation"
        className={`nav ${mobile ? "nav-open" : ""}`}
        aria-label={`${data.name} workspace`}
      >
        <Link
          className="return-link"
          href="/dashboard"
          title="Return to Main Dashboard"
        >
          ← <span>Return to Main Dashboard</span>
        </Link>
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
        <h2>{data.name}</h2>
        <small>Workspace</small>
        <Link
          href={base}
          title="Dashboard"
          onClick={() => setMobile(false)}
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
              onClick={() => setMobile(false)}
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
        <small>Curriculum</small>
        {categories.map((category) => (
          <div key={category.id} className="nav-category">
            <Link
              href={`${base}/learn`}
              title={category.name}
              onClick={() => setMobile(false)}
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
                  onClick={() => setMobile(false)}
                >
                  ∑ <span>{module.name}</span>
                </Link>
              ))}
          </div>
        ))}
        <small>Resources</small>
        {[
          ["glossary", "Glossary", "A"],
          ["documentation", "Documentation", "?"],
          ["hardware", "Hardware availability", "▣"],
        ].map(([id, label, icon]) => (
          <Link
            key={id}
            href={`${base}/resources#${id}`}
            title={label}
            onClick={() => setMobile(false)}
          >
            {icon} <span>{label}</span>
          </Link>
        ))}
        <Link href="/settings" title="Settings">
          ⚙ <span>Settings</span>
        </Link>
        {domain === "cryptography" && (
          <div className="nav-progress">
            <OrientationProgress />
          </div>
        )}
      </nav>
      {data.availability === "available" ? (
        children
      ) : (
        <main>
          <h1>{data.name}</h1>
          <p>This workspace is planned.</p>
        </main>
      )}
      <dialog
        ref={dialog}
        className="search-dialog"
        aria-label="Search CipherLab"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            dialog.current?.close();
          }
        }}
      >
        <div className="row">
          <h2>Search CipherLab</h2>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <label>
          Search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </label>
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
            ...lessons,
            ...Object.entries(labels)
              .filter(([key]) => key !== "learn")
              .map(([key, label]) => ({
                title: `${label} · ${key === "resources" ? "Resources" : "Pending"}`,
                href: `${base}/${key}`,
              })),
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
              </Link>
            ))}
        </div>
      </dialog>
    </div>
  );
}
