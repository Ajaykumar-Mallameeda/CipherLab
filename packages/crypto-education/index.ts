/** Educational modular exponentiation; inputs are canonical nonnegative decimal strings. */
export function modPow(
  base: string,
  exponent: string,
  modulus: string,
): string {
  return powerTrace(base, exponent, modulus).value;
}

export function powerTrace(base: string, exponent: string, modulus: string) {
  for (const input of [base, exponent, modulus]) {
    if (!/^(0|[1-9][0-9]{0,255})$/.test(input))
      throw new Error("Expected unsigned decimal integer");
  }
  const m = BigInt(modulus);
  if (m < 2n) throw new Error("Modulus must exceed one");
  let factor = BigInt(base) % m;
  let power = BigInt(exponent);
  let result = 1n;
  const trace: {
    exponent: string;
    factor: string;
    multiply: boolean;
    result: string;
  }[] = [];
  while (power > 0n) {
    const multiply = Boolean(power & 1n);
    if (multiply) result = (result * factor) % m;
    trace.push({
      exponent: power.toString(),
      factor: factor.toString(),
      multiply,
      result: result.toString(),
    });
    factor = (factor * factor) % m;
    power >>= 1n;
  }
  return { value: result.toString(), trace };
}

export function rsaReference(message: string) {
  if (!/^\d{1,4}$/.test(message) || BigInt(message) >= 3233n)
    throw new Error("Enter a whole number from 0 to 3232.");
  const { ciphertext, recovered, n, d, e } = rsaExperiment(
    "61",
    "53",
    "17",
    message,
  );
  return { ciphertext, recovered, n, d, e };
}

export function gcd(a: bigint, b: bigint): bigint {
  return euclid(a < 0n ? -a : a, b < 0n ? -b : b).gcd;
}

export function euclid(a: bigint, b: bigint) {
  let x = 1n,
    y = 0n;
  const trace: {
    a: bigint;
    b: bigint;
    quotient: bigint;
    remainder: bigint;
    coefficient: bigint;
  }[] = [];
  while (b !== 0n) {
    const quotient = a / b;
    trace.push({ a, b, quotient, remainder: a % b, coefficient: x });
    [a, b] = [b, a % b];
    [x, y] = [y, x - quotient * y];
  }
  return { gcd: a, coefficient: x, trace };
}

export function inverse(value: bigint, modulus: bigint): bigint {
  const result = euclid(value, modulus);
  if (result.gcd !== 1n) throw new Error("Exponent has no modular inverse.");
  return ((result.coefficient % modulus) + modulus) % modulus;
}

export function isPrime(value: bigint): boolean {
  if (value < 2n) return false;
  if (value > 999999999n)
    throw new Error("Educational primes must have at most nine digits.");
  for (let divisor = 2n; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0n) return false;
  }
  return true;
}

export function primeChoices(bits: number): bigint[] {
  if (!Number.isInteger(bits) || bits < 3 || bits > 8)
    throw new Error("Choose a bit length from 3 to 8.");
  const choices: bigint[] = [];
  for (
    let value = 1n << BigInt(bits - 1);
    value < 1n << BigInt(bits);
    value++
  ) {
    if (isPrime(value)) choices.push(value);
  }
  return choices;
}

function integer(value: string, name: string): bigint {
  if (!/^\d{1,9}$/.test(value.trim()))
    throw new Error(`${name} must be a nonnegative whole number.`);
  return BigInt(value);
}

export function rsaExperiment(
  pInput: string,
  qInput: string,
  eInput: string,
  message: string,
) {
  const p = integer(pInput, "p"),
    q = integer(qInput, "q");
  if (!isPrime(p) || !isPrime(q)) throw new Error("p and q must be prime.");
  if (p === q) throw new Error("Choose distinct primes.");
  const n = p * q,
    phi = (p - 1n) * (q - 1n);
  const e = integer(eInput, "e"),
    m = integer(message, "Message");
  if (e <= 1n || e >= phi || gcd(e, phi) !== 1n)
    throw new Error(
      "Choose an exponent between 1 and φ(n), coprime with φ(n).",
    );
  if (m >= n) throw new Error(`Message must be between 0 and ${n - 1n}.`);
  const d = inverse(e, phi);
  const ciphertext = modPow(m.toString(), e.toString(), n.toString());
  return {
    p,
    q,
    phi,
    ciphertext,
    recovered: modPow(ciphertext, d.toString(), n.toString()),
    n,
    d,
    e,
  };
}
