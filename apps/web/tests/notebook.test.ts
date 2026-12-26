import { expect, it } from "vitest";
import { parseNotebook, report } from "../lib/notebook";

it("validates versioned notebook records and recalculates altered ciphertext", () => {
  const record = {
    id: "325c5a19-16a6-4828-b3ea-aa7ab7895937",
    created: "2026-12-22T00:00:00.000Z",
    title: "Modified transmission",
    notes: "",
    type: "playground",
    draft: { p: "61", q: "53", e: "17", m: "65" },
    scenario: "tamper",
  };
  const parsed = parseNotebook(
    JSON.stringify({ version: 1, records: [record] }),
  );
  expect(report(parsed.records[0])).toContain(
    "Modified ciphertext=2791, recovered=768",
  );
  expect(report({ ...parsed.records[0], scenario: "observer" })).toContain(
    "Eve sees ciphertext 2790",
  );
  expect(report({ ...parsed.records[0], scenario: "equal" })).toContain(
    "Modified calculation rejected",
  );
  expect(report({ ...parsed.records[0], scenario: "expired" })).toContain(
    "Restore the experiment to verify",
  );
  expect(
    report({
      ...parsed.records[0],
      type: "sandbox",
      mode: "plaintext",
      sender: "a",
      receiver: "b",
      topology: {
        schemaVersion: 1,
        nodes: [
          { id: "a", type: "Alice", x: 0, y: 0 },
          { id: "b", type: "Bob", x: 50, y: 50 },
        ],
        edges: [{ id: "one", from: "a", to: "b", kind: "one" }],
      },
    }),
  ).toBe("Route: Alice → Bob\nPlaintext transmission: 65");
  expect(() =>
    parseNotebook(JSON.stringify({ version: 2, records: [record] })),
  ).toThrow();
  expect(() =>
    parseNotebook(JSON.stringify({ version: 1, records: [record, record] })),
  ).toThrow();
  expect(() =>
    parseNotebook(
      JSON.stringify({
        version: 1,
        records: [{ ...record, draft: { ...record.draft, m: "bad" } }],
      }),
    ),
  ).toThrow();
});
