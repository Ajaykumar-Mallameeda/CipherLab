/** Educational modular exponentiation; inputs are canonical nonnegative decimal strings. */
export function modPow(
  base: string,
  exponent: string,
  modulus: string,
): string {
  for (const input of [base, exponent, modulus]) {
    if (!/^(0|[1-9][0-9]{0,255})$/.test(input))
      throw new Error("Expected unsigned decimal integer");
  }
  const m = BigInt(modulus);
  if (m < 2n) throw new Error("Modulus must exceed one");
  let factor = BigInt(base) % m;
  let power = BigInt(exponent);
  let result = 1n;
  while (power > 0n) {
    if (power & 1n) result = (result * factor) % m;
    factor = (factor * factor) % m;
    power >>= 1n;
  }
  return result.toString();
}
