"use client";

import { useEffect, useRef, useState } from "react";
import { primeChoices } from "../../../packages/crypto-education";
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
  const [bits, setBits] = useState(6);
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
                    <dl>
                      {[
                        ["Prime p", data?.p.toString(), 0],
                        ["Prime q", data?.q.toString(), 0],
                        [
                          "Prime bit lengths",
                          data
                            ? `${data.p.toString(2).length}, ${data.q.toString(2).length}`
                            : undefined,
                          0,
                        ],
                        ["Modulus n", data?.n.toString(), 1],
                        [
                          "Modulus bit length",
                          data ? String(data.n.toString(2).length) : undefined,
                          1,
                        ],
                        ["Totient φ(n)", data?.phi.toString(), 1],
                        ["Public exponent", data?.e.toString(), 2],
                        [
                          "Private exponent (instructor)",
                          data?.d.toString(),
                          3,
                        ],
                        [
                          "Presented public key",
                          data ? `(${data.e}, ${data.n})` : undefined,
                          4,
                        ],
                        ["Original message", data ? inputs.m : undefined, 5],
                        [
                          "Ciphertext",
                          data
                            ? scenario === "tamper" &&
                              step === 5 &&
                              title !== "Baseline"
                              ? result?.baseline.ciphertext
                              : data.ciphertext
                            : undefined,
                          5,
                        ],
                        ["Recovered message", data?.recovered, 7],
                      ].map(([label, value, stage]) => (
                        <div className={styles.mathRow} key={String(label)}>
                          <dt>{String(label)}</dt>
                          <dd>{data && step >= Number(stage) ? value : "—"}</dd>
                        </div>
                      ))}
                    </dl>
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
            <div className="row" style={{ flexWrap: "wrap" }}>
              <label>
                Prime bit length{" "}
                <select
                  value={bits}
                  onChange={(e) => setBits(Number(e.target.value))}
                >
                  {[3, 4, 5, 6, 7, 8].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => {
                  const choices = primeChoices(bits);
                  const index = Math.floor(Math.random() * choices.length);
                  reset();
                  setInputs((old) => ({
                    ...old,
                    p: choices[index].toString(),
                    q: choices[(index + 1) % choices.length].toString(),
                  }));
                }}
              >
                New primes
              </button>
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
            <p>
              Textbook RSA · Individual primes 3–8 bits when generated. Trust
              date: 18 Dec 2026.
            </p>
          </section>
          <section className="panel stack" data-teach-math>
            <h2>Mathematical inspector</h2>
            {[
              ["Prime p", result?.baseline.p.toString(), 0],
              ["Prime q", result?.baseline.q.toString(), 0],
              [
                "Prime bit lengths",
                result
                  ? `${result.baseline.p.toString(2).length}, ${result.baseline.q.toString(2).length}`
                  : undefined,
                0,
              ],
              ["Modulus n", result?.baseline.n.toString(), 1],
              [
                "Modulus bit length",
                result
                  ? String(result.baseline.n.toString(2).length)
                  : undefined,
                1,
              ],
              ["Totient φ(n)", result?.baseline.phi.toString(), 1],
              ["Public exponent", result?.baseline.e.toString(), 2],
              [
                "Private exponent (instructor)",
                result?.baseline.d.toString(),
                3,
              ],
              [
                "Presented public key",
                result
                  ? `(${result.baseline.e}, ${result.baseline.n})`
                  : undefined,
                4,
              ],
              ["Original message", result ? inputs.m : undefined, 5],
            ].map(([label, value, stage]) => (
              <div
                className="row"
                style={{ justifyContent: "space-between" }}
                key={String(label)}
              >
                <span>{String(label)}</span>
                <code>{result && step >= Number(stage) ? value : "—"}</code>
              </div>
            ))}
            {result && step === 8 && (
              <>
                <hr />
                <strong>
                  Certificate: {result.trust.trusted ? "Trusted" : "Rejected"}
                </strong>
                {Object.entries(result.trust.checks).map(([name, valid]) => (
                  <div
                    className="row"
                    style={{ justifyContent: "space-between" }}
                    key={name}
                  >
                    <span>{name}</span>
                    <code>{valid ? "Pass" : "Fail"}</code>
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
