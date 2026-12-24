import { describe, expect, it } from "vitest";
import { rsaReference } from "../../../packages/crypto-education";

describe("RSA educational preview", () => {
  it("calculates the reference vector", () => {
    expect(rsaReference("65")).toEqual({
      ciphertext: "2790",
      recovered: "65",
      n: 3233n,
      d: 2753n,
      e: 17n,
    });
  });
  it.each(["0", "1", "42", "61", "3232"])("recovers %s", (message) => {
    expect(rsaReference(message).recovered).toBe(message);
  });
  it.each(["", "-1", "3233", "1.5", "abc"])("rejects %s", (message) => {
    expect(() => rsaReference(message)).toThrow();
  });
});
