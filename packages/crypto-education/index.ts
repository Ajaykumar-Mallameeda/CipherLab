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

export function rsaReference(message: string) {
  const p = 61n,
    q = 53n,
    e = 17n;
  const n = p * q;
  const phi = (p - 1n) * (q - 1n);
  if (!/^\d{1,4}$/.test(message) || BigInt(message) >= n)
    throw new Error("Enter a whole number from 0 to 3232.");
  let d = 1n;
  while ((d * e) % phi !== 1n) d++;
  const ciphertext = modPow(
    BigInt(message).toString(),
    e.toString(),
    n.toString(),
  );
  return {
    ciphertext,
    recovered: modPow(ciphertext, d.toString(), n.toString()),
    n,
    d,
    e,
  };
}
