"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Lesson, Progress } from "@/lib/types";
import { api } from "@/lib/api";
import { useIdentity, useRsaDraft } from "../components/identity-context";
import { LessonDiagram } from "./lesson-diagram";
import {
  isPrime,
  primeChoices,
  rsaExperiment,
} from "../../../packages/crypto-education";
import {
  verifyCertificate,
  type Scenario,
} from "../../../packages/crypto-education/scenarios";

const questions = [
  {
    prompt: "Which key should Alice use to encrypt a message for Bob?",
    options: ["Bob’s public key", "Bob’s private key", "The CA’s public key"],
    answer: 0,
    hint: "Choose the recipient’s shareable key.",
  },
  {
    prompt: "Which value stays inside Bob’s boundary?",
    options: ["Ciphertext c", "Public exponent e", "Private exponent d"],
    answer: 2,
    hint: "Look for the exponent Bob uses when recovering the message.",
  },
  {
    prompt: "Which key verifies the signature on Bob’s certificate?",
    options: ["Bob’s public key", "The CA’s public key", "Bob’s private key"],
    answer: 1,
    hint: "Identify the party that issued and signed the certificate.",
  },
];

const scenes = [
  [
    "start",
    "Two keys, two roles",
    "Follow one message from Alice to Bob.",
    "Bob makes a pair of related keys. Alice can use the public half to encrypt a message. Bob alone holds the private half needed to recover it. Click an actor in the diagram to inspect their role.",
  ],
  [
    "actors",
    "Meet Alice and Bob",
    "Identify who owns the keys.",
    "Alice is the sender and Bob is the recipient. Bob publishes his public key and keeps his private key in his own boundary. The channel carries only what the two parties choose to send.",
  ],
  [
    "primes",
    "Choose two primes",
    "Set the inputs for Bob’s key pair.",
    "A prime has exactly two positive divisors. Choose distinct primes manually or generate them by bit length.",
  ],
  [
    "modulus",
    "Calculate the modulus",
    "Multiply p and q.",
    "Both keys use the modulus n. Modular arithmetic folds values into the range 0 through n − 1.",
  ],
  [
    "totient",
    "Calculate Euler’s totient",
    "Count the residues coprime to n.",
    "For distinct primes, the totient is (p − 1)(q − 1).",
  ],
  [
    "exponent",
    "Choose a public exponent",
    "Find an exponent coprime to φ(n).",
    "The greatest common divisor of e and φ(n) must equal one.",
  ],
  [
    "inverse",
    "Derive the private exponent",
    "Calculate the modular inverse.",
    "The extended Euclidean algorithm finds d such that e × d leaves remainder one modulo φ(n).",
  ],
  [
    "keys",
    "Assemble the key pair",
    "Pair each exponent with the modulus.",
    "Bob shares (e, n) and retains (d, n) privately.",
  ],
  [
    "share",
    "Share Bob’s public key",
    "Share the public key with Alice.",
    "Anyone can encrypt for Bob using his public key.",
  ],
  [
    "encrypt",
    "Encrypt a message",
    "Transform plaintext.",
    "Alice raises the message to e modulo n.",
  ],
  [
    "send",
    "Send the ciphertext",
    "Transmit the encrypted value.",
    "The channel carries ciphertext, while Bob retains the private key.",
  ],
  [
    "decrypt",
    "Decrypt and verify",
    "Recover the numerical message.",
    "Bob raises the ciphertext to d modulo n. Successful decryption does not establish integrity.",
  ],
  [
    "authority",
    "Request a certificate",
    "Bind Bob’s identity to his public key.",
    "Bob sends his identity and public key to the CA, which signs a certificate-like record.",
  ],
  [
    "trust",
    "Verify certificate trust",
    "Check the issuer, validity and expected identity.",
    "Alice checks the issuer’s signature separately from using Bob’s key to encrypt a message.",
  ],
  [
    "assessment",
    "Test your understanding",
    "Apply the key and certificate roles.",
    "Choose an answer for each question. Use a hint and retry when needed.",
  ],
  [
    "summary",
    "Review your results",
    "Compare inputs and outputs.",
    "Review your latest computation and repeat with different parameters.",
  ],
];
const actors = [
  {
    name: "Alice",
    detail:
      "Alice encrypts using Bob’s public key (e, n). She never needs Bob’s private key.",
  },
  {
    name: "Bob",
    detail:
      "Bob alone holds his private key (d, n). He uses it to recover the original numerical message.",
  },
];
export function Orientation({
  lessons,
  records,
  initial,
  domain,
}: {
  lessons: Lesson[];
  records: Progress[];
  initial: string;
  domain: string;
}) {
  const [index, setIndex] = useState(
    Math.max(
      0,
      scenes.findIndex((scene) => scene[0] === initial),
    ),
  );
  const [inspected, setInspected] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [progress, setProgress] = useState(records);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useRsaDraft("lesson", {
    p: "61",
    q: "53",
    e: "17",
    m: "65",
  });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const values = Object.fromEntries(
      ["p", "q", "e", "m"].map((key) => [key, params.get(key)]),
    );
    if (
      Object.values(values).every((value) => value && /^\d{1,9}$/.test(value))
    )
      queueMicrotask(() => setDraft(values as typeof draft));
  }, [setDraft]);
  const [bits, setBits] = useState(6);
  const [output, setOutput] = useState("");
  const [completedThrough, setCompletedThrough] = useState(1);
  const [motionRun, setMotionRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const channel = useRef<SVGSVGElement>(null);
  const [trustCase, setTrustCase] = useState<Scenario>("normal");
  const [trustChecks, setTrustChecks] =
    useState<Awaited<ReturnType<typeof verifyCertificate>>["checks"]>();
  const [question, setQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [answerChoices, setAnswerChoices] = useState<number[]>([]);
  const identity = useIdentity();
  const snapshotKey = identity
    ? `cipherlab-lesson-snapshot-v1:${identity.id}`
    : null;
  useEffect(() => {
    if (!snapshotKey) return;
    const query = new URLSearchParams(window.location.search);
    if (
      !["p", "q", "e", "m"].every((key) =>
        /^\d{1,9}$/.test(query.get(key) ?? ""),
      )
    )
      return;
    queueMicrotask(() => {
      try {
        const snapshot = JSON.parse(
          localStorage.getItem(snapshotKey) ?? "null",
        );
        if (
          !snapshot ||
          !["p", "q", "e", "m"].every(
            (key) => snapshot.draft?.[key] === query.get(key),
          )
        )
          return;
        const completed = Number(snapshot.completedThrough);
        if (Number.isInteger(completed) && completed >= 1 && completed <= 15) {
          if (completed >= 2) {
            const p = BigInt(snapshot.draft.p),
              q = BigInt(snapshot.draft.q);
            if (!isPrime(p) || !isPrime(q) || p === q) return;
          }
          if (completed >= 6)
            rsaExperiment(
              snapshot.draft.p,
              snapshot.draft.q,
              snapshot.draft.e,
              "0",
            );
          setCompletedThrough(completed);
        }
        if (
          Array.isArray(snapshot.answerChoices) &&
          snapshot.answerChoices.length <= questions.length &&
          snapshot.answerChoices.every(
            (choice: number, i: number) => choice === questions[i].answer,
          )
        ) {
          setAnswerChoices(snapshot.answerChoices);
          setAnswers(snapshot.answerChoices.map((_: number, i: number) => i));
          setQuestion(
            Math.min(snapshot.answerChoices.length, questions.length - 1),
          );
        }
      } catch {}
    });
  }, [snapshotKey]);
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState("");
  const scene = scenes[index];
  const lesson = lessons.find((item) => item.slug === scene[0]);
  const reviewed = progress.some(
    (record) => record.lesson_id === lesson?.id && record.status === "reviewed",
  );
  const assessmentScore = progress.find(
    (record) =>
      record.lesson_id ===
      lessons.find((item) => item.slug === "assessment")?.id,
  )?.assessment_score;
  let calculated: ReturnType<typeof rsaExperiment> | undefined;
  if (completedThrough >= 6) {
    try {
      calculated = rsaExperiment(
        draft.p,
        draft.q,
        draft.e,
        completedThrough >= 9 ? draft.m : "0",
      );
    } catch {
      calculated = undefined;
    }
  }
  const primesAccepted = completedThrough >= 2;
  const n =
    completedThrough >= 3
      ? (BigInt(draft.p) * BigInt(draft.q)).toString()
      : undefined;
  const certificateIssued = completedThrough >= 12;
  const motionReady = Boolean(output) && index >= 2 && index <= 13;
  const diagramValues = {
    p: primesAccepted ? draft.p : undefined,
    q: primesAccepted ? draft.q : undefined,
    n,
    phi:
      completedThrough >= 4
        ? ((BigInt(draft.p) - 1n) * (BigInt(draft.q) - 1n)).toString()
        : undefined,
    e: completedThrough >= 5 ? draft.e : undefined,
    d: calculated?.d.toString(),
    public:
      calculated && (index < 8 ? completedThrough >= 7 : completedThrough >= 8)
        ? `(${calculated.e}, ${calculated.n})`
        : undefined,
    private:
      calculated && completedThrough >= 7
        ? `(${calculated.d}, ${calculated.n})`
        : undefined,
    message: completedThrough >= 9 ? `m = ${draft.m}` : undefined,
    cipherPrepared:
      completedThrough >= 9 ? calculated?.ciphertext.toString() : undefined,
    cipher:
      calculated && completedThrough >= 10
        ? `c = ${calculated.ciphertext}`
        : undefined,
    recovered:
      calculated && completedThrough >= 11
        ? `m′ = ${calculated.recovered}`
        : undefined,
    ca: certificateIssued ? "Signed issuer" : undefined,
    certificate: certificateIssued ? "Bob’s certificate" : undefined,
    verdict:
      index === 13 && output
        ? output.startsWith("Trusted:")
          ? "Trusted"
          : "Rejected"
        : undefined,
  };
  function go(next: number) {
    setIndex(next);
    setInspected([]);
    setSelected(undefined);
    setError("");
    setOutput("");
    setPaused(false);
    channel.current?.unpauseAnimations();
  }
  function inspect(name: string) {
    setSelected(name);
    if (name === "Alice" || name === "Bob")
      setInspected((previous) => [...new Set([...previous, name])]);
  }
  async function complete() {
    if (!lesson || (index < 2 && inspected.length < 2)) return;
    if (index === 14 && answers.length !== questions.length) return;
    if (index >= 3 && index <= 13 && completedThrough < index - 1) {
      setError(`Complete “${scenes[completedThrough + 1][1]}” first.`);
      return;
    }
    setBusy(true);
    if (index >= 2 && index !== 14) {
      try {
        if (!/^\d{1,9}$/.test(draft.p) || !/^\d{1,9}$/.test(draft.q))
          throw new Error("Enter whole-number primes.");
        const p = BigInt(draft.p),
          q = BigInt(draft.q);
        if (!isPrime(p) || !isPrime(q) || p === q)
          throw new Error("Choose two distinct prime numbers.");
        if (index === 2) setOutput(`p = ${p}, q = ${q}`);
        else if (index === 3) setOutput(`n = ${p} × ${q} = ${p * q}`);
        else if (index === 4)
          setOutput(`φ(n) = (${p} − 1)(${q} − 1) = ${(p - 1n) * (q - 1n)}`);
        else {
          const values = rsaExperiment(
            draft.p,
            draft.q,
            draft.e,
            index < 9 ? "0" : draft.m,
          );
          if (index === 12 || index === 13) {
            const verification = await verifyCertificate(
              index === 12 ? "normal" : trustCase,
              `(${values.e}, ${values.n})`,
            );
            if (index === 13) setTrustChecks(verification.checks);
            setOutput(
              index === 12
                ? `Certificate requested for ${verification.record.subject} · ${verification.record.key} · signed by ${verification.record.issuer}`
                : `${verification.trusted ? "Trusted" : "Rejected"}: ${Object.entries(
                    verification.checks,
                  )
                    .map(
                      ([name, passed]) =>
                        `${name} ${passed ? "passed" : "failed"}`,
                    )
                    .join(" · ")}`,
            );
          } else if (index === 15) {
            setOutput(
              `p=${values.p}, q=${values.q}, n=${values.n}, φ(n)=${values.phi}, e=${values.e}, d=${values.d}, c=${values.ciphertext}, recovered=${values.recovered}`,
            );
          } else
            setOutput(
              [
                `gcd(${values.e}, ${values.phi}) = 1`,
                `d = ${values.d}`,
                `Public (${values.e}, ${values.n}) · Private (${values.d}, ${values.n})`,
                `Bob → Alice: (${values.e}, ${values.n})`,
                `c = ${draft.m}^${values.e} mod ${values.n} = ${values.ciphertext}`,
                `Alice → Bob: ${values.ciphertext}`,
                `Recovered message = ${values.recovered}`,
              ][index - 5],
            );
        }
        setError("");
        setCompletedThrough((previous) => Math.max(previous, index));
        setMotionRun((previous) => previous + 1);
        setPaused(false);
        channel.current?.unpauseAnimations();
      } catch (cause) {
        setOutput("");
        setError((cause as Error).message);
        setBusy(false);
        return;
      }
    }
    setBusy(true);
    try {
      const saved =
        index === 14
          ? await api<Progress>(`/progress/${lesson.id}/assessment`, {
              method: "POST",
              body: JSON.stringify({ answers: answerChoices }),
            })
          : await api<Progress>(`/progress/${lesson.id}`, {
              method: "PUT",
              body: JSON.stringify({ status: "reviewed" }),
            });
      if (index === 14)
        setOutput(
          `${saved.assessment_score} of ${questions.length} questions correct. Assessment recorded.`,
        );
      setProgress((previous) => [
        ...previous.filter((record) => record.lesson_id !== saved.lesson_id),
        saved,
      ]);
      window.dispatchEvent(new Event("cipherlab-progress"));
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="lesson-main">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href={`/workspace/${domain}`}>Lab library</Link> ›{" "}
        <Link href={`/workspace/${domain}/learn`}>Cryptography</Link> ›
        Traditional cryptography
      </nav>
      <div className="lesson-heading">
        <div>
          <h1>RSA &amp; PKI laboratory</h1>
          <p>Generate keys, exchange a message, and verify a certificate.</p>
        </div>
        <Link
          className="button"
          href={`/workspace/${domain}/sandbox?${new URLSearchParams({ ...draft, lesson: scene[0] })}`}
          onClick={() => {
            if (snapshotKey) {
              try {
                localStorage.setItem(
                  snapshotKey,
                  JSON.stringify({ draft, completedThrough, answerChoices }),
                );
              } catch {
                setError("Lesson snapshot could not be saved on this browser.");
              }
            }
          }}
        >
          Open in Sandbox
        </Link>
      </div>
      <div className="lesson-columns">
        <section className="workbench">
          <figure
            className={`instrument ${index === 14 ? "knowledge-instrument" : ""}`}
          >
            <figcaption>
              <strong>
                {index === 14
                  ? "Knowledge assessment"
                  : index >= 2 && index <= 7
                    ? "Key derivation"
                    : index >= 12 && index <= 13
                      ? "Certificate trust"
                      : "Communication channel"}
              </strong>
              {index !== 14 && (
                <button
                  className="ghost"
                  disabled={busy || !motionReady}
                  onClick={() => {
                    setMotionRun((previous) => previous + 1);
                    setPaused(false);
                    channel.current?.unpauseAnimations();
                  }}
                >
                  ↻ Replay
                </button>
              )}
              {index >= 2 && index <= 13 && (
                <button
                  className="ghost"
                  disabled={!motionReady}
                  onClick={() => {
                    if (paused) channel.current?.unpauseAnimations();
                    else channel.current?.pauseAnimations();
                    setPaused(!paused);
                  }}
                >
                  {paused ? "Resume" : "Pause"}
                </button>
              )}
            </figcaption>
            <div className="channel-canvas">
              {index === 14 ? (
                <div className="stack knowledge-check">
                  <p>
                    Question {question + 1} of {questions.length}
                  </p>
                  <h2>{questions[question].prompt}</h2>
                  <div className="knowledge-options">
                    {questions[question].options.map((option, i) => (
                      <button
                        key={option}
                        disabled={answers.includes(question)}
                        aria-pressed={
                          answers.includes(question) &&
                          i === questions[question].answer
                        }
                        onClick={() => {
                          if (i === questions[question].answer) {
                            setAnswers((previous) => [...previous, question]);
                            setAnswerChoices((previous) => [...previous, i]);
                            setFeedback("Correct.");
                          } else setFeedback("Try again.");
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  <p role="status">{feedback}</p>
                  <div className="row">
                    <button className="ghost" onClick={() => setHint(!hint)}>
                      {hint ? "Hide hint" : "Show hint"}
                    </button>
                    {answers.includes(question) &&
                      question < questions.length - 1 && (
                        <button
                          onClick={() => {
                            setQuestion(question + 1);
                            setFeedback("");
                            setHint(false);
                          }}
                        >
                          Next question
                        </button>
                      )}
                  </div>
                  {hint && <p>{questions[question].hint}</p>}
                </div>
              ) : (
                <LessonDiagram
                  kind={
                    index >= 2 && index <= 7
                      ? "math"
                      : index === 12 || index === 13
                        ? "trust"
                        : "channel"
                  }
                  values={diagramValues}
                  selected={selected}
                  onSelect={inspect}
                  channelRef={channel}
                  motion={
                    motionReady ? { id: motionRun, scene: scene[0] } : undefined
                  }
                  trustVerdict={
                    index === 13 && output
                      ? output.startsWith("Trusted:")
                        ? "trusted"
                        : "rejected"
                      : undefined
                  }
                  trustChecks={index === 13 && output ? trustChecks : undefined}
                />
              )}
            </div>
            {index !== 14 && (
              <div className="instrument-foot" role="status">
                {selected
                  ? `${selected} selected`
                  : output
                    ? "Operation complete"
                    : "Select a node to inspect it"}
              </div>
            )}
          </figure>
          <section className="panel operation">
            {(index < 2 || index >= 14) && (
              <h2>{index < 2 ? "Explore the key roles" : scene[1]}</h2>
            )}
            {index < 2 ? (
              <p>Inspect Alice and Bob to complete this orientation step.</p>
            ) : (
              <>
                {index === 2 && (
                  <div
                    className="row"
                    style={{
                      flexWrap: "nowrap",
                      alignItems: "flex-end",
                      gap: "8px",
                    }}
                  >
                    <label
                      style={{ display: "grid", gap: "4px", fontSize: "12px" }}
                    >
                      Prime p
                      <input
                        style={{ width: "68px", padding: "6px 8px" }}
                        value={draft.p}
                        onChange={(e) => {
                          setDraft({ ...draft, p: e.target.value });
                          setCompletedThrough(1);
                          setOutput("");
                        }}
                      />
                    </label>
                    <label
                      style={{ display: "grid", gap: "4px", fontSize: "12px" }}
                    >
                      Prime q
                      <input
                        style={{ width: "68px", padding: "6px 8px" }}
                        value={draft.q}
                        onChange={(e) => {
                          setDraft({ ...draft, q: e.target.value });
                          setCompletedThrough(1);
                          setOutput("");
                        }}
                      />
                    </label>
                    <label
                      style={{ display: "grid", gap: "4px", fontSize: "12px" }}
                    >
                      Bits
                      <select
                        style={{ padding: "6px 8px" }}
                        value={bits}
                        onChange={(e) => setBits(Number(e.target.value))}
                      >
                        {[3, 4, 5, 6, 7, 8].map((bit) => (
                          <option key={bit}>{bit}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      onClick={() => {
                        const choices = primeChoices(bits);
                        const i = Math.floor(Math.random() * choices.length);
                        setDraft({
                          ...draft,
                          p: String(choices[i]),
                          q: String(choices[(i + 1) % choices.length]),
                        });
                        setCompletedThrough(1);
                        setOutput("");
                      }}
                    >
                      New primes
                    </button>
                  </div>
                )}
                {index === 5 && (
                  <label>
                    Public exponent e
                    <input
                      value={draft.e}
                      onChange={(e) => {
                        setDraft({ ...draft, e: e.target.value });
                        setCompletedThrough((previous) =>
                          Math.min(previous, 4),
                        );
                        setOutput("");
                      }}
                    />
                  </label>
                )}
                {index === 9 && (
                  <label>
                    Plaintext m
                    <input
                      value={draft.m}
                      onChange={(e) => {
                        setDraft({ ...draft, m: e.target.value });
                        setCompletedThrough((previous) =>
                          Math.min(previous, 8),
                        );
                        setOutput("");
                      }}
                    />
                  </label>
                )}
                {index === 13 && (
                  <label>
                    Trust case
                    <select
                      value={trustCase}
                      onChange={(e) => {
                        setTrustCase(e.target.value as Scenario);
                        setCompletedThrough((previous) =>
                          Math.min(previous, 12),
                        );
                        setOutput("");
                      }}
                    >
                      <option value="normal">Trusted certificate</option>
                      <option value="expired">Expired certificate</option>
                      <option value="untrusted">Untrusted issuer</option>
                      <option value="edited">Modified signature record</option>
                      <option value="substituted">
                        Substituted public key
                      </option>
                    </select>
                  </label>
                )}
              </>
            )}
            <button
              className="primary"
              disabled={
                busy ||
                !lesson ||
                (index === 14 && answers.length !== questions.length) ||
                (index < 2 && (reviewed || inspected.length < 2))
              }
              onClick={complete}
            >
              {index < 2
                ? reviewed
                  ? "Orientation reviewed"
                  : "Complete orientation step"
                : [
                    "Use these primes",
                    "Calculate n",
                    "Calculate φ(n)",
                    "Check exponent",
                    "Calculate d",
                    "Generate key pair",
                    "Share public key",
                    "Encrypt message",
                    "Send ciphertext",
                    "Decrypt message",
                    "Request certificate",
                    "Verify certificate",
                    "Review knowledge check",
                    "Calculate summary",
                  ][index - 2]}
            </button>
            {output && index !== 14 && (
              <p>Step complete. Continue when you’re ready.</p>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        </section>
        <aside className="panel inspector">
          <small>
            {index < 2
              ? "Orientation"
              : index < 8
                ? "Key generation"
                : index < 12
                  ? "Message exchange"
                  : index < 14
                    ? "Certificate trust"
                    : index === 14
                      ? "Knowledge check"
                      : "Experiment summary"}
          </small>
          <h2>{scene[1]}</h2>
          <strong>{scene[2]}</strong>
          <p>{scene[3]}</p>
          {index >= 2 && index <= 11 && (
            <p
              className="lesson-readout"
              style={{
                padding: "8px 10px",
                background: "var(--surface)",
                borderRadius: "8px",
                fontSize: "13px",
              }}
            >
              <code>
                {
                  [
                    "p, q ∈ primes · p ≠ q",
                    "n = p × q",
                    "φ(n) = (p − 1)(q − 1)",
                    "1 < e < φ(n) · gcd(e, φ(n)) = 1",
                    "d ≡ e⁻¹ (mod φ(n))",
                    "Public (e, n) · Private (d, n)",
                    "Bob → Alice: (e, n)",
                    "c = m^e mod n",
                    "Alice → Bob: c",
                    "m = c^d mod n",
                  ][index - 2]
                }
              </code>
            </p>
          )}
          {output && (
            <p className="lesson-readout" role="status">
              <code>{output}</code>
            </p>
          )}
          {(index === 14 || index === 15) && assessmentScore != null && (
            <p role="status">
              Recorded knowledge check: {assessmentScore}/3
              {assessmentScore === 3 ? " · Passed" : ""}
            </p>
          )}
          {selected && (
            <section className="lesson-readout" aria-live="polite">
              <h3>{selected}</h3>
              <p>
                {actors.find((actor) => actor.name === selected)?.detail ??
                  scene[3]}
              </p>
              <code>
                {selected === "Alice"
                  ? "c = mᵉ mod n"
                  : selected === "Bob"
                    ? "m = cᵈ mod n"
                    : output || "Complete the operation to inspect its result."}
              </code>
            </section>
          )}
          <hr />
          <h3>Educational model</h3>
          <p>
            Toy RSA uses tiny primes and no padding. It is insecure and
            unsuitable for protecting real information.
          </p>
        </aside>
      </div>
      <nav className="scene-track" aria-label="Scene navigation">
        {scenes.map(([id, title], i) => (
          <button
            key={id}
            title={title}
            aria-label={`${i + 1}. ${title}`}
            aria-current={index === i ? "step" : undefined}
            disabled={busy}
            onClick={() => go(i)}
          >
            {String(i + 1).padStart(2, "0")}
          </button>
        ))}
      </nav>
      <div className="scene-footer">
        <span>Step {index + 1} of 16</span>
        <div className="row">
          <button
            data-teach-step="previous"
            disabled={index === 0 || busy}
            onClick={() => go(index - 1)}
          >
            ← Previous
          </button>
          <button
            className="primary"
            data-teach-step="next"
            disabled={
              index === 15 ||
              busy ||
              (index >= 2 && index <= 13 && completedThrough < index) ||
              (index === 14 && assessmentScore !== questions.length)
            }
            onClick={() => go(index + 1)}
          >
            Next →
          </button>
        </div>
      </div>
    </main>
  );
}
