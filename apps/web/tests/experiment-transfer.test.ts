
import { describe, expect, it, vi } from "vitest";
import { experimentTransfer, lessonPath, readTransfer, sceneIntent, transferLink } from "../lib/experiment-transfer";
import { rsaScenes } from "../features/visual-teaching/scene-registry";

describe("experiment transfer", () => {
  it("binds canonical scene URLs and keeps prime lengths and exact results", () => {
    for (const scene of rsaScenes) expect(sceneIntent(lessonPath(scene.slug), new URLSearchParams())).toBe(scene.slug);
    const input = { p:"61", q:"53", e:"17", m:"65" };
    const transfer = experimentTransfer(input, 8, "teaching", "sandbox", "encrypt");
    expect(transfer).toMatchObject({
      version: 1, scene: "encrypt", draft: input, bits: 8, primeBits: {p:6,q:6},
      result: { n:"3233", phi:"3120", d:"2753", ciphertext:"2790", recovered:"65" },
    });
  });

  it("refuses corrupted input, unknown versions, and other accounts", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    try {
      const transfer = experimentTransfer({p:"11",q:"17",e:"7",m:"42"}, 4, "teaching", "studio", "encrypt");
      const url = new URL(transferLink("learner-a", transfer), "http://localhost");
      expect(readTransfer("learner-a", "studio", url.searchParams)?.transfer.result.ciphertext).toBe("15");
      expect(() => readTransfer("learner-b", "studio", url.searchParams)).toThrow("unavailable");
      expect(() => readTransfer("learner-a", "sandbox", url.searchParams)).toThrow("Unsupported");
      const key = [...values.keys()][0];
      values.set(key, JSON.stringify({...transfer,version:2}));
      expect(() => readTransfer("learner-a", "studio", url.searchParams)).toThrow("Unsupported");
      expect(() => readTransfer("learner-a", "studio", new URLSearchParams("p=61&q=53&e=17&m=3233"))).toThrow();
      expect(() => readTransfer("learner-a", "studio", new URLSearchParams("p=61&q=53&e=17"))).toThrow("Incomplete");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
