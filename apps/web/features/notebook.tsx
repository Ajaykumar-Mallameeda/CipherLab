"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./studio.module.css";
import {
  loadNotebook,
  parseNotebook,
  report,
  writeNotebook,
  type NotebookRecord,
} from "@/lib/notebook";

export function Notebook() {
  const [records, setRecords] = useState<NotebookRecord[]>([]);
  const [storageKey, setStorageKey] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const visibleRecords = records.filter((record) =>
    `${record.title} ${record.notes} ${record.type}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const pathname = usePathname();
  useEffect(() => {
    loadNotebook()
      .then(({ storageKey, book }) => {
        setStorageKey(storageKey);
        setRecords(book.records);
      })
      .catch((cause) => setStatus(cause.message));
  }, []);
  function write(next: NotebookRecord[]) {
    try {
      if (!storageKey) throw new Error("Notebook is unavailable.");
      writeNotebook(storageKey, next);
      setRecords(next);
      setStatus("Saved on this browser.");
      return true;
    } catch (cause) {
      setStatus((cause as Error).message);
      return false;
    }
  }
  return (
    <section className="stack notebook-workspace">
      <header className={styles.heading}>
        <div>
          <h1>Experiment Notebook</h1>
          <p>
            Keep a local record of your experiments and observations on this
            browser.
          </p>
        </div>
        <div className="row">
          <button
            disabled={!storageKey}
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify({ version: 1, records }, null, 2)], {
                  type: "application/json",
                }),
              );
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "cipherlab-notebook.json";
              anchor.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Export JSON
          </button>
          <label className={styles.notebookImport}>
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              disabled={!storageKey}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 1_000_000)
                    throw new Error("File exceeds 1 MB.");
                  const book = parseNotebook(await file.text());
                  const latest = await loadNotebook();
                  if (latest.storageKey !== storageKey)
                    throw new Error(
                      "Notebook account changed. Reload and retry.",
                    );
                  const added = new Map(
                    latest.book.records.map((record) => [record.id, record]),
                  );
                  for (const record of book.records) {
                    if (!added.has(record.id)) added.set(record.id, record);
                  }
                  const count = added.size - latest.book.records.length;
                  if (count === 0) setStatus("No new records to import.");
                  else if (write([...added.values()]))
                    setStatus(
                      `Imported ${count} ${count === 1 ? "record" : "records"} on this browser.`,
                    );
                } catch (cause) {
                  setStatus((cause as Error).message);
                }
              }}
            />
          </label>
        </div>
      </header>
      <label className={styles.notebookSearch}>
        Search records
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {status && <p role="status">{status}</p>}
      <div className={`stack ${styles.notebookList}`}>
        {visibleRecords.map((record) => (
          <article className="panel stack" key={record.id}>
            <label>
              Title
              <input
                value={record.title}
                maxLength={120}
                onChange={(e) =>
                  write(
                    records.map((item) =>
                      item.id === record.id
                        ? { ...item, title: e.target.value }
                        : item,
                    ),
                  )
                }
              />
            </label>
            <p>
              {record.type} · {record.created.slice(0, 10)}
            </p>
            <label>
              Personal notes
              <textarea
                value={record.notes}
                maxLength={8000}
                onChange={(e) =>
                  write(
                    records.map((item) =>
                      item.id === record.id
                        ? { ...item, notes: e.target.value }
                        : item,
                    ),
                  )
                }
              />
            </label>
            <div className="row">
              <Link
                className="button"
                href={`${pathname.replace(/notebook$/, "")}${record.type}?record=${record.id}`}
              >
                Restore
              </Link>
              <button
                onClick={() => {
                  if (window.confirm("Delete this record?"))
                    write(records.filter((item) => item.id !== record.id));
                }}
              >
                Delete
              </button>
              <button
                onClick={(event) => {
                  const article = event.currentTarget.closest("article");
                  if (!article) return;
                  article.classList.add("notebook-print-target");
                  const cleanup = () =>
                    article.classList.remove("notebook-print-target");
                  window.addEventListener("afterprint", cleanup, {
                    once: true,
                  });
                  window.print();
                }}
              >
                Print report
              </button>
            </div>
            <details>
              <summary>Calculated experiment report</summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>{report(record)}</pre>
            </details>
            <div className="notebook-print-report">
              <h2>{record.title}</h2>
              <p>
                {record.type} · {record.created.slice(0, 10)}
              </p>
              <p>{record.notes}</p>
              <pre>{report(record)}</pre>
            </div>
          </article>
        ))}
      </div>
      {storageKey && !visibleRecords.length && (
        <p>
          {records.length
            ? "No matching records."
            : "No records yet. Save a completed experiment from Studio, Playground or Sandbox."}
        </p>
      )}
      {!storageKey && !status && <p role="status">Loading notebook…</p>}
      <style jsx global>{`
        .notebook-print-report {
          display: none;
        }
        @media print {
          body:has(.notebook-print-target)
            *:not(:has(.notebook-print-target)):not(.notebook-print-target):not(
              .notebook-print-target *
            ) {
            display: none !important;
          }
          .notebook-print-target > :not(.notebook-print-report) {
            display: none !important;
          }
          .notebook-print-target .notebook-print-report {
            display: block;
            background: white;
            color: black;
            padding: 24px;
          }
          .notebook-print-report pre {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
          }
        }
      `}</style>
    </section>
  );
}
