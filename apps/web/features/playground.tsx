"use client";

import { useEffect, useRef, useState } from "react";
import {
  compareScenario,
  experimentStages,
  scenarios,
  type Scenario,
} from "../../../packages/crypto-education/scenarios";
import styles from "./studio.module.css";
import { useRsaDraft } from "../components/identity-context";
import { restoreExperiment, saveExperiment } from "@/lib/notebook";
import { ExperimentConsole } from "./experiment-console";

export function Playground() {
  const [scenario, setScenario] = useState<Scenario>("tamper");
  useEffect(() => {
    const choice = new URLSearchParams(window.location.search).get("scenario");
    if (scenarios.some(([id]) => id === choice))
      queueMicrotask(() => setScenario(choice as Scenario));
  }, []);
  const [inputs, setInputs] = useRsaDraft("playground", {
    p: "61",
    q: "53",
    e: "17",
    m: "65",
  });
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof compareScenario>>>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [step, setStep] = useState(-1);
  useEffect(() => {
    restoreExperiment("playground")
      .then(async (record) => {
        if (record) {
          setInputs(record.draft);
          setScenario(record.scenario as Scenario);
          setResult(
            await compareScenario(
              record.draft.p,
              record.draft.q,
              record.draft.e,
              record.draft.m,
              record.scenario as Scenario,
            ),
          );
          setStep(8);
        }
      })
      .catch((cause) => setError(cause.message));
  }, [setInputs]);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const generation = useRef(0);
  useEffect(() => {
    if (!playing || step >= 8) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step === 7) setPlaying(false);
    }, 850 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, step, speed]);
  function reset() {
    generation.current++;
    setBusy(false);
    setPlaying(false);
    setResult(undefined);
    setStep(-1);
    setError("");
  }
  async function run(play = false) {
    reset();
    const token = generation.current;
    setBusy(true);
    try {
      const comparison = await compareScenario(
        inputs.p,
        inputs.q,
        inputs.e,
        inputs.m,
        scenario,
      );
      if (token !== generation.current) return;
      setResult(comparison);
      setStep(play ? 0 : 8);
      setPlaying(play);
    } catch (cause) {
      if (token === generation.current) setError((cause as Error).message);
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }
  return (
    <section className={`stack ${styles.studio} ${styles.workflow}`}>
      <header className={styles.heading}>
        <div>
          <h1>Security Playground</h1>
          <p>
            Change a security assumption and inspect the first point of
            divergence.
          </p>
        </div>
        <button
          disabled={!result || step !== 8}
          onClick={() =>
            saveExperiment({ type: "playground", draft: inputs, scenario })
              .then(() => setNotice("Saved to your local notebook."))
              .catch((cause) => setNotice(cause.message))
          }
        >
          Save experiment
        </button>
        {notice && (
          <span className={styles.notice} role="status">
            {notice}
          </span>
        )}
      </header>
      <div className="dashboard-lower">
        <div className="stack">
          <section className="panel stack">
            <div className="row" style={{ flexWrap: "wrap" }}>
              <button className="primary" disabled={busy} onClick={() => run()}>
                Run experiment
              </button>
              <button
                data-teach-step="previous"
                disabled={step <= 0}
                onClick={() => {
                  setPlaying(false);
                  setStep(step - 1);
                }}
              >
                Previous
              </button>
              <button
                data-teach-step="next"
                disabled={!result || step === 8}
                onClick={() => {
                  setPlaying(false);
                  setStep(step + 1);
                }}
              >
                Step
              </button>
              <button
                disabled={playing || !result || step === 8}
                onClick={() => setPlaying(true)}
              >
                Play
              </button>
              <button disabled={!playing} onClick={() => setPlaying(false)}>
                Pause
              </button>
              <button disabled={busy} onClick={() => run(true)}>
                Replay
              </button>
              <button onClick={reset}>Reset</button>
              <label>
                Speed{" "}
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
            </div>
            <nav className="scene-track" aria-label="Comparison stages">
              {experimentStages.map((stage, i) => (
                <button
                  key={i}
                  title={stage}
                  aria-label={`Stage ${i + 1}: ${stage}`}
                  disabled={!result}
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => {
                    setPlaying(false);
                    setStep(i);
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
            <p className={styles.stageStatus} role="status">
              {busy
                ? "Verifying certificate signature…"
                : step >= 0
                  ? `${step + 1}/9 · ${experimentStages[step]}`
                  : "Run to inspect actual outcomes."}
            </p>
            {result && step >= result.firstDivergenceStage && (
              <p className={styles.divergence} role="status">
                {scenario !== "normal" && (
                  <strong>First divergent result. </strong>
                )}
                {result.divergence}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <div className={styles.comparison}>
              {[
                ["Baseline", result?.baseline],
                [
                  scenarios.find((entry) => entry[0] === scenario)?.[1],
                  result?.modified ??
                    (result && step < result.firstDivergenceStage
                      ? result.baseline
                      : undefined),
                ],
              ].map(([title, values]) => {
                const data = typeof values === "object" ? values : undefined;
                return (
                  <div key={String(title)}>
                    <h3>{String(title)}</h3>
                    <div className={`instrument ${styles.instrument}`}>
                      <div>
                        <span>Alice</span>
                        <h2>
                          <code>{step >= 5 && data ? inputs.m : "?"}</code>
                        </h2>
                        <p>Plaintext</p>
                      </div>
                      <div className={styles.payload}>
                        {step >= 6 && <span aria-hidden="true">→</span>}
                        <code>
                          {step >= 5 && data
                            ? scenario === "tamper" &&
                              step === 5 &&
                              title !== "Baseline"
                              ? result?.baseline.ciphertext
                              : data.ciphertext
                            : "···"}
                        </code>
                        <p>
                          {step >= 6
                            ? experimentStages[step]
                            : "Awaiting ciphertext"}
                        </p>
                      </div>
                      <div>
                        <span>Bob</span>
                        <h2>
                          <code>
                            {step >= 7 && data ? data.recovered : "?"}
                          </code>
                        </h2>
                        <p>Recovered</p>
                      </div>
                    </div>
                    {data && (
                      <dl>
                        <dt>Modulus n</dt>
                        <dd>{step >= 1 ? data.n.toString() : "—"}</dd>
                        <dt>Totient φ(n)</dt>
                        <dd>{step >= 1 ? data.phi.toString() : "—"}</dd>
                        <dt>Private exponent (instructor)</dt>
                        <dd>{step >= 3 ? data.d.toString() : "—"}</dd>
                      </dl>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          <ExperimentConsole
            result={result?.baseline}
            step={step}
            trust={
              result?.trust.trusted
                ? "Trusted"
                : result
                  ? "Rejected"
                  : "Verification pending"
            }
            difference={
              result && scenario !== "normal"
                ? {
                    stage: result.firstDivergenceStage,
                    message: result.divergence,
                    rejected: !result.modified || !result.trust.trusted,
                  }
                : undefined
            }
            error={error}
            onJump={(stage) => {
              setPlaying(false);
              setStep(stage);
            }}
          />
        </div>
        <aside className="stack">
          <section className="panel stack">
            <h2>Parameters</h2>
            <div className={styles.fields}>
              {Object.entries(inputs).map(([key, value]) => (
                <label key={key}>
                  {
                    {
                      p: "Prime p",
                      q: "Prime q",
                      e: "Public exponent e",
                      m: "Plaintext m",
                    }[key as keyof typeof inputs]
                  }
                  <input
                    value={value}
                    onChange={(e) => {
                      reset();
                      setInputs((old) => ({ ...old, [key]: e.target.value }));
                    }}
                  />
                </label>
              ))}
            </div>
            <label>
              Scenario
              <select
                value={scenario}
                onChange={(e) => {
                  reset();
                  setScenario(e.target.value as Scenario);
                }}
              >
                {scenarios.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <p>Textbook RSA is an educational model.</p>
          </section>
          <section className="panel stack" data-teach-math>
            <h2>Certificate checks</h2>
            <p>
              Educational certificate-like record using a genuine local ECDSA
              signature, not an X.509 certificate.
            </p>
            {result && step === 8 && (
              <>
                <strong>{result.trust.trusted ? "Trusted" : "Rejected"}</strong>
                {Object.entries(result.trust.checks).map(([name, valid]) => (
                  <div key={name}>
                    {name}: {valid ? "Pass" : "Fail"}
                  </div>
                ))}
              </>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}
