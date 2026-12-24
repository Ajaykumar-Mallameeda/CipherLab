import { describe, expect, it } from "vitest";
import {
  modPow,
  primeChoices,
  rsaExperiment,
} from "../../../packages/crypto-education";

describe("configurable educational RSA", () => {
  it("derives the original reference and tampered ciphertext", () => {
    const result = rsaExperiment("61", "53", "17", "65");
    expect(result).toMatchObject({
      n: 3233n,
      phi: 3120n,
      d: 2753n,
      ciphertext: "2790",
      recovered: "65",
    });
    expect(modPow("2791", result.d.toString(), result.n.toString())).toBe(
      "768",
    );
  });
  it.each(["0", "3232"])("round trips boundary %s", (message) => {
    expect(rsaExperiment("61", "53", "17", message).recovered).toBe(message);
  });
  it.each([
    ["60", "53", "17", "65"],
    ["53", "53", "17", "65"],
    ["61", "53", "2", "65"],
    ["61", "53", "17", "-1"],
    ["61", "53", "17", "3233"],
    ["61.5", "53", "17", "65"],
  ])("rejects invalid input %s %s %s %s", (p, q, e, m) => {
    expect(() => rsaExperiment(p, q, e, m)).toThrow();
  });
  it("provides choices at each original bit length", () => {
    for (let bits = 3; bits <= 8; bits++)
      expect(primeChoices(bits).length).toBeGreaterThanOrEqual(2);
    expect(rsaExperiment("11", "13", "7", "42").recovered).toBe("42");
  });
});
