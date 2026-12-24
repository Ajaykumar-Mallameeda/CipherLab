import { describe, expect, it } from "vitest";
import { modPow } from "../../../packages/crypto-education";
import {
  virtualAdapter,
  physicalAdapter,
} from "../../../packages/simulation-core";
describe("educational reference", () => {
  it("matches RSA vector", () => {
    expect(modPow("65", "17", "3233")).toBe("2790");
    expect(modPow("2790", "2753", "3233")).toBe("65");
    expect(modPow("2791", "2753", "3233")).toBe("768");
  });
  it("rejects invalid inputs", () => {
    expect(() => modPow("1", "-1", "3")).toThrow();
    expect(() => modPow("1", "1", "0")).toThrow();
  });
  it("executes virtual and refuses physical", async () => {
    const request = {
      schemaVersion: 1,
      runId: "test",
      operation: "modular-power",
      base: "65",
      exponent: "17",
      modulus: "3233",
    } as const;
    expect((await virtualAdapter.execute(request)).value).toBe("2790");
    expect((await physicalAdapter.execute(request)).state).toBe("failed");
  });
});
