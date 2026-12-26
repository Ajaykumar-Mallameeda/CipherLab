"use client";
import { useState } from "react";
import Link from "next/link";
import { useRsaDraft } from "../components/identity-context";
import { LessonDiagram } from "./lesson-diagram";
import styles from "./studio.module.css";
import { rsaExperiment } from "../../../packages/crypto-education";
import {
  verifyCertificate,
  type Scenario,
} from "../../../packages/crypto-education/scenarios";
export function PKI() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [date, setDate] = useState("2026-12-18");
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof verifyCertificate>>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string>();
  const [parameters] = useRsaDraft("studio", {
    p: "61",
    q: "53",
    e: "17",
    m: "65",
  });
  return (
    <section className="stack">
      <header className={styles.heading}>
        <div>
          <h1>PKI and certificate trust</h1>
          <p>Educational certificate-like records signed with ECDSA P-256.</p>
        </div>
        <Link className="button" href="/workspace/cryptography/learn">
          Open PKI lessons
        </Link>
      </header>
      <div className="dashboard-lower">
        <section className="panel stack">
          <h2>Root → intermediate → Bob</h2>
          <p>
            The local authority signs a record binding Bob’s textbook RSA public
            key. Verification checks identity, key binding, issuer, dates and
            cryptographic signatures.
          </p>
          <label>
            Scenario
            <select
              value={scenario}
              disabled={busy}
              onChange={(e) => {
                setScenario(e.target.value as Scenario);
                setResult(undefined);
                setSelected(undefined);
              }}
            >
              {[
                ["normal", "Trusted chain"],
                ["expired", "Expired certificate"],
                ["untrusted", "Untrusted issuer"],
                ["edited", "Edited signed record"],
                ["substituted", "Substituted public key"],
              ].map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Classroom verification date
            <input
              type="date"
              value={date}
              disabled={busy}
              onChange={(event) => {
                setDate(event.target.value);
                setResult(undefined);
                setSelected(undefined);
              }}
            />
          </label>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const key = rsaExperiment(
                  parameters.p,
                  parameters.q,
                  parameters.e,
                  "0",
                );
                setResult(
                  await verifyCertificate(
                    scenario,
                    `(${key.e}, ${key.n})`,
                    date,
                  ),
                );
                setSelected(undefined);
              } catch (cause) {
                setError((cause as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Generate and verify chain
          </button>
          {error && <p role="alert">{error}</p>}
          {busy && <p role="status">Signing and verifying…</p>}
          {result && (
            <>
              <h2 role="status">{result.trusted ? "Trusted" : "Rejected"}</h2>
              <div className={`instrument ${styles.certificateCanvas}`}>
                <LessonDiagram
                  kind="trust"
                  values={{
                    ca: result.record.issuer,
                    certificate: result.record.subject,
                    public: result.record.key,
                  }}
                  selected={selected}
                  onSelect={setSelected}
                  trustVerdict={result.trusted ? "trusted" : "rejected"}
                  trustChecks={result.checks}
                />
              </div>
              <dl>
                {Object.entries(result.record).map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              {Object.entries(result.checks).map(([check, valid]) => (
                <p key={check}>
                  {check}: {valid ? "Pass" : "Fail"}
                </p>
              ))}
            </>
          )}
        </section>
        <aside className="panel stack">
          <h2>Scope</h2>
          <p>
            The local issuer signs the educational record. Verification checks
            the signature, identity, dates, and key binding outside browser
            X.509 validation.
          </p>
          <p>
            RSA key parameters come from{" "}
            <Link href="/workspace/cryptography/studio">Experiment Studio</Link>
            .
          </p>
          {selected && result && (
            <section className="lesson-readout" aria-live="polite">
              <h3>{selected}</h3>
              <p>
                {
                  (
                    {
                      "Authority (CA)": `Issuer: ${result.record.issuer}`,
                      Alice:
                        "The verifier checks the expected issuer, identity and public key.",
                      Certificate: `Signed identity: ${result.record.subject}`,
                      Bob: `Presented public key: ${result.record.key}`,
                    } as Record<string, string>
                  )[selected]
                }
              </p>
            </section>
          )}
        </aside>
      </div>
    </section>
  );
}
