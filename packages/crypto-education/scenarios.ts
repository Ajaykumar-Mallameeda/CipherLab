import { modPow, rsaExperiment } from "./index";

export const scenarios = [
  ["normal", "Normal RSA exchange"],
  ["equal", "Equal primes"],
  ["exponent", "Non-coprime public exponent"],
  ["range", "Message outside range"],
  ["observer", "Passive Eve observation"],
  ["tamper", "Modified ciphertext"],
  ["substituted", "Substituted public key"],
  ["expired", "Expired certificate"],
  ["untrusted", "Untrusted certificate issuer"],
  ["edited", "Modified signed certificate"],
] as const;

export type Scenario = (typeof scenarios)[number][0];

export const studioPresets = [
  ["standard", "Standard RSA", { p: "61", q: "53", e: "17", m: "65" }],
  ["small", "Small prime RSA", { p: "5", q: "11", e: "3", m: "7" }],
  [
    "alternative",
    "Alternative valid key",
    { p: "47", q: "59", e: "17", m: "65" },
  ],
  ["invalid", "Invalid prime input", { p: "60", q: "53", e: "17", m: "65" }],
] as const;

export const experimentStages = [
  "Select primes",
  "Modulus and totient",
  "Public exponent",
  "Private exponent",
  "Publish public key",
  "Encrypt message",
  "Transmit ciphertext",
  "Decrypt at Bob",
  "Verify certificate trust",
] as const;
const divergenceStages: Record<Scenario, number> = {
  normal: 8,
  equal: 0,
  exponent: 2,
  range: 5,
  observer: 6,
  tamper: 6,
  substituted: 4,
  expired: 8,
  untrusted: 8,
  edited: 8,
};

function alternateKey(key: string) {
  return key === "(17, 2773)"
    ? rsaExperiment("61", "53", "17", "0")
    : rsaExperiment("47", "59", "17", "0");
}

export async function verifyCertificate(
  scenario: Scenario,
  key: string,
  date = "2026-12-18",
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error("Choose a valid certificate verification date.");
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  const record = {
    subject: "Bob",
    key,
    issuer: scenario === "untrusted" ? "Unknown issuer" : "Campus CA",
    from: "2026-01-01",
    until: scenario === "expired" ? "2026-12-17" : "2027-12-31",
  };
  const encode = (value: typeof record) =>
    new TextEncoder().encode(JSON.stringify(value));
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    pair.privateKey,
    encode(record),
  );
  const presented =
    scenario === "edited" ? { ...record, subject: "Eve" } : record;
  const alternative =
    scenario === "substituted" ? alternateKey(key) : undefined;
  const expectedKey = alternative
    ? `(${alternative.e}, ${alternative.n})`
    : key;
  const checks = {
    signature: await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      pair.publicKey,
      signature,
      encode(presented),
    ),
    issuer: presented.issuer === "Campus CA",
    identity: presented.subject === "Bob",
    validity: presented.from <= date && presented.until >= date,
    key: presented.key === expectedKey,
  };
  return {
    record: presented,
    date,
    checks,
    trusted: Object.values(checks).every(Boolean),
  };
}

export function compareScenarioMath(
  p: string,
  q: string,
  e: string,
  m: string,
  scenario: Scenario,
) {
  const baseline = rsaExperiment(p, q, e, m);
  let modified = baseline;
  let divergence = "No difference in the RSA calculation.";
  let error = "";
  try {
    if (scenario === "equal") modified = rsaExperiment(p, p, e, m);
    if (scenario === "exponent") modified = rsaExperiment(p, q, "2", m);
    if (scenario === "range")
      modified = rsaExperiment(p, q, e, baseline.n.toString());
  } catch (cause) {
    error = (cause as Error).message;
    divergence = `Input validation: ${error}`;
  }
  if (scenario === "tamper") {
    const ciphertext = (
      (BigInt(baseline.ciphertext) + 1n) %
      baseline.n
    ).toString();
    modified = {
      ...baseline,
      ciphertext,
      recovered: modPow(
        ciphertext,
        baseline.d.toString(),
        baseline.n.toString(),
      ),
    };
    divergence = `Transmission: ${baseline.ciphertext} → ${ciphertext}. Bob recovers ${modified.recovered}. Textbook RSA has no independent integrity check.`;
  }
  if (scenario === "observer")
    divergence = `Eve sees ciphertext ${baseline.ciphertext}. Observation alone does not demonstrate plaintext recovery.`;
  if (scenario === "substituted") {
    const alternative = alternateKey(`(${baseline.e}, ${baseline.n})`);
    divergence = `Public key exchange: presented (${alternative.e}, ${alternative.n}) differs from Bob's (${baseline.e}, ${baseline.n}).`;
    if (BigInt(m) >= alternative.n) {
      error = "Message is outside the substituted key's modulus.";
      divergence += ` ${error}`;
    } else {
      const ciphertext = modPow(
        BigInt(m).toString(),
        alternative.e.toString(),
        alternative.n.toString(),
      );
      modified = {
        ...baseline,
        ciphertext,
        recovered: modPow(
          ciphertext,
          baseline.d.toString(),
          baseline.n.toString(),
        ),
      };
    }
  }
  return {
    baseline,
    modified: error ? null : modified,
    divergence,
    firstDivergenceStage: divergenceStages[scenario],
  };
}

export async function compareScenario(
  p: string,
  q: string,
  e: string,
  m: string,
  scenario: Scenario,
) {
  const comparison = compareScenarioMath(p, q, e, m, scenario);
  const { baseline } = comparison;
  let { divergence } = comparison;
  const trust = await verifyCertificate(
    scenario,
    `(${baseline.e}, ${baseline.n})`,
  );
  if (["expired", "untrusted", "edited"].includes(scenario))
    divergence = `Certificate verification: ${Object.entries(trust.checks)
      .filter(([, valid]) => !valid)
      .map(([name]) => name)
      .join(", ")} failed.`;
  return { ...comparison, divergence, trust };
}
