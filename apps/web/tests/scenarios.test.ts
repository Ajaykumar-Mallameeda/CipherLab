import { describe, expect, it } from "vitest";
import {
  compareScenario,
  scenarios,
  compareScenarioMath,
  verifyCertificate,
} from "../../../packages/crypto-education/scenarios";

describe("security comparison", () => {
  it.each(scenarios.map(([id]) => id))("calculates scenario %s", async (id) => {
    const comparison = await compareScenario("61", "53", "17", "65", id);
    expect(comparison.baseline.recovered).toBe("65");
    if (id === "tamper")
      expect(comparison.modified).toMatchObject({
        ciphertext: "2791",
        recovered: "768",
      });
    if (["equal", "exponent", "range"].includes(id))
      expect(comparison.modified).toBeNull();
    if (["expired", "untrusted", "edited", "substituted"].includes(id))
      expect(comparison.trust.trusted).toBe(false);
    else expect(comparison.trust.trusted).toBe(true);
  });
  it("changes a substituted key even when the baseline uses the alternate preset", () => {
    expect(
      compareScenarioMath("47", "59", "17", "65", "substituted").divergence,
    ).toContain("presented (17, 3233)");
    expect(
      compareScenarioMath("61", "53", "17", "3000", "substituted").modified,
    ).toBeNull();
  });
  it("checks the selected validity date and rejects invalid dates", async () => {
    expect(
      (await verifyCertificate("normal", "(17, 3233)", "2028-01-01")).checks
        .validity,
    ).toBe(false);
    expect(
      (await verifyCertificate("normal", "(17, 3233)", "2026-01-01")).trusted,
    ).toBe(true);
    await expect(
      verifyCertificate("normal", "(17, 3233)", "2026-02-30"),
    ).rejects.toThrow("valid certificate verification date");
  });
});
