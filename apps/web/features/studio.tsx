"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./studio.module.css";
import { restoreExperiment, saveExperiment } from "../lib/notebook";
import { useRsaDraft } from "../components/identity-context";
import { ExperimentConsole } from "./experiment-console";
import {
  primeChoices,
  rsaExperiment,
  euclid,
  powerTrace,
} from "../../../packages/crypto-education";
import {
  verifyCertificate,
  experimentStages as stages,
  studioPresets,
} from "../../../packages/crypto-education/scenarios";

const defaults = { p: "61", q: "53", e: "17", m: "65" };

export function Studio() {
  const [inputs, setInputs] = useRsaDraft("studio", defaults);
  const [bits, setBits] = useState(6);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [packetPaused, setPacketPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const generation = useRef(0);
  const [trust, setTrust] = useState("");
  const [result, setResult] = useState<ReturnType<typeof rsaExperiment>>();
  const [presetId, setPresetId] = useState("");
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const preset = studioPresets.find(([id]) => id === query.get("preset"));
    if (preset && !query.has("record"))
      queueMicrotask(() => {
        setPresetId(preset[0]);
        setInputs({ ...preset[2] });
      });
  }, [setInputs]);
  useEffect(() => {
    restoreExperiment("studio")
      .then(async (record) => {
        if (record) {
          setInputs(record.draft);
          setResult(
            rsaExperiment(
              record.draft.p,
              record.draft.q,
              record.draft.e,
              record.draft.m,
            ),
          );
          setStep(8);
          const token = ++generation.current;
          const values = rsaExperiment(
            record.draft.p,
            record.draft.q,
            record.draft.e,
            record.draft.m,
          );
          const checked = await verifyCertificate(
            "normal",
            `(${values.e}, ${values.n})`,
          );
          if (token === generation.current)
            setTrust(checked.trusted ? "Trusted" : "Rejected");
        }
      })
      .catch((cause) => setError(cause.message));
  }, [setInputs]);
  useEffect(() => {
    if (!playing || step >= stages.length - 1) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === stages.length - 1) setPlaying(false);
    }, 850 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, step, speed]);
  function reset() {
    generation.current++;
    setTrust("");
    setPlaying(false);
    setPacketPaused(false);
    setStep(-1);
    setResult(undefined);
    setError("");
  }
  function start(play: boolean, target = 0) {
    try {
      const calculated = rsaExperiment(inputs.p, inputs.q, inputs.e, inputs.m);
      setResult(calculated);
      const token = ++generation.current;
      setTrust("Verification pending");
      verifyCertificate("normal", `(${calculated.e}, ${calculated.n})`)
        .then((check) => {
          if (token === generation.current)
            setTrust(check.trusted ? "Trusted" : "Rejected");
        })
        .catch(() => {
          if (token === generation.current)
            setTrust("Verification unavailable");
        });
      setError("");
      setStep(target);
      setPlaying(play);
      setPacketPaused(false);
    } catch (cause) {
      reset();
      setError((cause as Error).message);
    }
  }
  function change(name: keyof typeof defaults, value: string) {
    reset();
    setPresetId("");
    setInputs((previous) => ({ ...previous, [name]: value }));
  }
  function jump(target: number) {
    setPlaying(false);
    setPacketPaused(false);
    setStep(target);
  }
  const readouts = [
    ["Prime p", result?.p.toString(), 0],
    ["Prime q", result?.q.toString(), 0],
    [
      "Prime bit lengths",
      result
        ? `${result.p.toString(2).length}, ${result.q.toString(2).length}`
        : undefined,
      0,
    ],
    ["Modulus n", result?.n.toString(), 1],
    [
      "Modulus bit length",
      result ? String(result.n.toString(2).length) : undefined,
      1,
    ],
    ["Totient φ(n)", result?.phi.toString(), 1],
    ["Public exponent", result?.e.toString(), 2],
    ["Private exponent (instructor)", result?.d.toString(), 3],
    [
      "Presented public key",
      result ? `(${result.e}, ${result.n})` : undefined,
      4,
    ],
    ["Original message", result ? inputs.m : undefined, 5],
    ["Ciphertext", result?.ciphertext, 5],
    ["Recovered message", result?.recovered, 7],
    ["Certificate", trust || "Verification pending", 8],
  ] as const;
  return (
    <section className={`stack ${styles.studio} ${styles.workflow}`}>
      <header className={styles.heading}>
        <div>
          <h1>Experiment Studio</h1>
          <p>Configure and execute a complete RSA communication experiment.</p>
        </div>
        <div className="row">
          <button
            disabled={!result || step !== 8}
            onClick={() =>
              saveExperiment({ type: "studio", draft: inputs })
                .then(() => setNotice("Saved to your local notebook."))
                .catch((cause) => setNotice(cause.message))
            }
          >
            Save experiment
          </button>
          <Link
            className="button"
            href={`/workspace/cryptography/sandbox?${new URLSearchParams({ ...inputs, source: "studio" })}`}
          >
            Open in Sandbox
          </Link>
        </div>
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
              <button className="primary" onClick={() => start(false, 8)}>
                Run experiment
              </button>
              <button
                data-teach-step="previous"
                disabled={step <= 0}
                onClick={() => jump(step - 1)}
              >
                Previous
              </button>
              <button
                data-teach-step="next"
                disabled={step === 8}
                onClick={() => (result ? jump(step + 1) : start(false))}
              >
                Step
              </button>
              <button
                disabled={step === 8 || playing}
                onClick={() => {
                  if (result) {
                    setPacketPaused(false);
                    setPlaying(true);
                  } else start(true);
                }}
              >
                Play
              </button>
              <button
                disabled={!playing}
                onClick={() => {
                  setPacketPaused(true);
                  setPlaying(false);
                }}
              >
                Pause
              </button>
              <button onClick={() => start(true)}>Replay</button>
              <button onClick={reset}>Reset</button>
              <label>
                Speed{" "}
                <select
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
            </div>
            <nav className="scene-track" aria-label="Experiment stages">
              {stages.map((stage, index) => (
                <button
                  key={stage}
                  title={stage}
                  aria-current={step === index ? "step" : undefined}
                  onClick={() => start(false, index)}
                >
                  {index + 1}
                </button>
              ))}
            </nav>
            <p className={styles.stageStatus} role="status">
              {step >= 0
                ? `${step + 1}/${stages.length} · ${stages[step]}`
                : "Configure parameters and run, or step through the experiment."}
            </p>
            {error && <p role="alert">{error}</p>}
            <div className={`instrument ${styles.instrument}`}>
              <div>
                Alice
                <h2>
                  <code>{step >= 5 ? inputs.m : "?"}</code>
                </h2>
                Plaintext
              </div>
              <div
                className={styles.payload}
                data-transmitting={step === 6}
                data-paused={packetPaused}
                style={{ animationDuration: `${650 / speed}ms` }}
              >
                {step >= 6 && <span aria-hidden="true">→</span>}
                <code>{step >= 5 ? result?.ciphertext : "···"}</code>
                <p>{step >= 6 ? stages[step] : "Awaiting ciphertext"}</p>
                {step < 0 && <p>Ready</p>}
              </div>
              <div>
                Bob
                <h2>
                  <code>{step >= 7 ? result?.recovered : "?"}</code>
                </h2>
                Recovered
              </div>
            </div>
          </section>
          <ExperimentConsole
            result={result}
            step={step}
            trust={trust}
            error=""
            onJump={jump}
          />
        </div>
        <aside className="stack">
          <section className="panel stack">
            <h2>Parameters</h2>
            <label>
              Experiment preset
              <select
                value={presetId}
                onChange={(event) => {
                  const preset = studioPresets.find(
                    ([id]) => id === event.target.value,
                  );
                  setPresetId(event.target.value);
                  if (preset) {
                    reset();
                    setInputs({ ...preset[2] });
                  }
                }}
              >
                <option value="">Choose preset</option>
                {studioPresets.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.fields}>
              {(
                [
                  ["p", "Prime p"],
                  ["q", "Prime q"],
                  ["e", "Public exponent e"],
                  ["m", "Plaintext m"],
                ] as const
              ).map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    value={inputs[name]}
                    inputMode="numeric"
                    onChange={(event) => change(name, event.target.value)}
                  />
                </label>
              ))}
            </div>
            <div className="row">
              <label>
                Prime bit length{" "}
                <select
                  value={bits}
                  onChange={(event) => setBits(Number(event.target.value))}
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
                  setPresetId("");
                  setInputs((previous) => ({
                    ...previous,
                    p: choices[index].toString(),
                    q: choices[(index + 1) % choices.length].toString(),
                  }));
                }}
              >
                New primes
              </button>
            </div>
            <p>
              Textbook RSA is educational and unsuitable for protecting real
              information.
            </p>
          </section>
          <section className="panel stack" data-teach-math>
            <h2>Mathematical inspector</h2>
            {readouts.map(([label, value, stage]) => (
              <div
                className="row"
                style={{ justifyContent: "space-between" }}
                key={label}
              >
                <span>{label}</span>
                <code>{result && step >= stage ? value : "—"}</code>
              </div>
            ))}
            {result && step >= 2 && (
              <details>
                <summary>Euclidean, inverse and exponentiation trace</summary>
                <div style={{ overflowWrap: "anywhere" }}>
                  {euclid(result.e, result.phi).trace.map((row, i) => (
                    <p key={i}>
                      <code>
                        {String(row.a)} = {String(row.quotient)} ×{" "}
                        {String(row.b)} + {String(row.remainder)}
                      </code>
                    </p>
                  ))}
                  {step >= 5 &&
                    powerTrace(
                      BigInt(inputs.m).toString(),
                      result.e.toString(),
                      result.n.toString(),
                    ).trace.map((row, i) => (
                      <p key={i}>
                        <code>
                          Exponent {row.exponent} · factor {row.factor} · result{" "}
                          {row.result}
                        </code>
                      </p>
                    ))}
                </div>
              </details>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}
