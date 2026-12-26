import { z } from "zod";
import { api } from "./api";
import type { Identity } from "./types";
import { modPow, rsaExperiment } from "../../../packages/crypto-education";
import {
  scenarios,
  compareScenarioMath,
  type Scenario,
} from "../../../packages/crypto-education/scenarios";
import {
  connect,
  route,
  type Topology,
} from "../../../packages/simulation-core";

const draftSchema = z.object({
  p: z.string().regex(/^\d{1,9}$/),
  q: z.string().regex(/^\d{1,9}$/),
  e: z.string().regex(/^\d{1,9}$/),
  m: z.string().regex(/^\d{1,9}$/),
});
const topologySchema = z.object({
  schemaVersion: z.literal(1),
  nodes: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        type: z.enum(["Alice", "Bob", "Eve", "Relay", "CA"]),
        x: z.number().finite().min(0).max(720),
        y: z.number().finite().min(0).max(420),
      }),
    )
    .max(14),
  edges: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        from: z.string().max(100),
        to: z.string().max(100),
        kind: z.enum(["one", "two", "observe", "trust"]),
      }),
    )
    .max(91),
});
const recordSchema = z
  .object({
    id: z.string().uuid(),
    created: z.string().datetime(),
    title: z.string().min(1).max(120),
    notes: z.string().max(8000),
    type: z.enum(["studio", "playground", "sandbox"]),
    draft: draftSchema,
    scenario: z.string().optional(),
    topology: topologySchema.optional(),
    sender: z.string().optional(),
    receiver: z.string().optional(),
    mode: z.enum(["encrypted", "plaintext"]).optional(),
    tamper: z.boolean().optional(),
    requireTrust: z.boolean().optional(),
    trustCase: z.enum(["normal", "expired", "untrusted", "edited"]).optional(),
  })
  .superRefine((record, context) => {
    if (
      record.type === "playground" &&
      !scenarios.some(([id]) => id === record.scenario)
    )
      context.addIssue({ code: "custom", message: "Invalid scenario" });
    if (record.type === "sandbox") {
      if (!record.topology) {
        context.addIssue({ code: "custom", message: "Missing topology" });
        return;
      }
      let graph: Topology = { ...record.topology, edges: [] };
      try {
        if (
          new Set(graph.nodes.map((node) => node.id)).size !==
          graph.nodes.length
        )
          throw new Error("Duplicate nodes");
        for (const edge of record.topology.edges) graph = connect(graph, edge);
      } catch (cause) {
        context.addIssue({ code: "custom", message: (cause as Error).message });
      }
    }
  });
const bookSchema = z
  .object({ version: z.literal(1), records: z.array(recordSchema).max(100) })
  .refine(
    (book) =>
      new Set(book.records.map((record) => record.id)).size ===
      book.records.length,
    "Duplicate record IDs",
  );
export type NotebookRecord = z.infer<typeof recordSchema>;
async function key() {
  const identity = await api<Identity>("/auth/me");
  return `cipherlab-notebook-v1:${identity.id}`;
}
export function parseNotebook(input: string) {
  if (input.length > 1_000_000) throw new Error("Notebook exceeds 1 MB.");
  return bookSchema.parse(JSON.parse(input));
}
export async function loadNotebook() {
  const storageKey = await key();
  const raw = localStorage.getItem(storageKey);
  return {
    storageKey,
    book: raw
      ? parseNotebook(raw)
      : { version: 1 as const, records: [] as NotebookRecord[] },
  };
}
export function writeNotebook(storageKey: string, records: NotebookRecord[]) {
  localStorage.setItem(
    storageKey,
    JSON.stringify(bookSchema.parse({ version: 1, records })),
  );
}
export async function saveExperiment(
  input: Omit<NotebookRecord, "id" | "created" | "notes" | "title">,
) {
  const { storageKey, book } = await loadNotebook();
  const record = recordSchema.parse({
    ...input,
    id: crypto.randomUUID(),
    created: new Date().toISOString(),
    title: `${input.type[0].toUpperCase()}${input.type.slice(1)} experiment`,
    notes: "",
  });
  writeNotebook(storageKey, [record, ...book.records]);
  return record;
}
export async function restoreExperiment(type: NotebookRecord["type"]) {
  const id = new URLSearchParams(window.location.search).get("record");
  if (!id) return undefined;
  const { book } = await loadNotebook();
  return book.records.find(
    (record) => record.id === id && record.type === type,
  );
}
export function report(record: NotebookRecord) {
  try {
    let pathDescription = "";
    if (record.type === "sandbox") {
      const path = route(
        record.topology!,
        record.sender ?? "",
        record.receiver ?? "",
      );
      const names = path.map(
        (id) => record.topology!.nodes.find((node) => node.id === id)!.type,
      );
      pathDescription = `Route: ${names.join(" → ")}\n`;
      if (record.mode === "plaintext")
        return `${pathDescription}Plaintext transmission: ${record.draft.m}`;
      route(record.topology!, record.receiver ?? "", record.sender ?? "");
    }
    const result = rsaExperiment(
      record.draft.p,
      record.draft.q,
      record.draft.e,
      record.draft.m,
    );
    const baseline = `p=${result.p}, q=${result.q}, n=${result.n}, φ(n)=${result.phi}, e=${result.e}, d=${result.d}, c=${result.ciphertext}, recovered=${result.recovered}`;
    if (record.tamper || record.scenario === "tamper") {
      const modified = ((BigInt(result.ciphertext) + 1n) % result.n).toString();
      return `${pathDescription}${baseline}\nModified ciphertext=${modified}, recovered=${modPow(modified, result.d.toString(), result.n.toString())}`;
    }
    if (record.type === "playground") {
      const comparison = compareScenarioMath(
        record.draft.p,
        record.draft.q,
        record.draft.e,
        record.draft.m,
        record.scenario as Scenario,
      );
      const changed = comparison.modified;
      const trust = ["expired", "untrusted", "edited", "substituted"].includes(
        record.scenario ?? "",
      )
        ? "\nRestore the experiment to verify the certificate signature and policy checks."
        : "";
      return `${scenarios.find(([id]) => id === record.scenario)?.[1]}\nBaseline: ${baseline}\n${changed ? `Modified: ciphertext=${changed.ciphertext}, recovered=${changed.recovered}` : "Modified calculation rejected"}\n${comparison.divergence}${trust}`;
    }
    return pathDescription + baseline;
  } catch (cause) {
    return (cause as Error).message;
  }
}
