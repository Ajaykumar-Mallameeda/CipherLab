"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { modPow, rsaExperiment } from "../../../packages/crypto-education";
import { useIdentity } from "../components/identity-context";
import {
  topologyChallengeKey,
  topologyChallenges,
} from "@/lib/topology-challenges";

const reference = rsaExperiment("61", "53", "17", "65");
const challenges = [
  [
    "Construct a valid RSA key pair",
    "For p=61, q=53, e=17, calculate d.",
    "Use the modular inverse of e modulo the totient.",
    reference.d.toString(),
  ],
  [
    "Recover an encrypted message",
    "Decrypt 2790 for p=61, q=53, e=17.",
    "Derive d and use modular exponentiation.",
    reference.recovered,
  ],
  [
    "Diagnose a certificate trust failure",
    "Certificate expires 2025-12-31. At 2026-12-18 enter expired, trusted or mismatch.",
    "Compare the dates.",
    "expired",
  ],
  [
    "Predict modified transmission",
    "Ciphertext 2790 becomes 2791. Predict Bob’s recovered message.",
    "Apply Bob’s private exponent to 2791.",
    modPow("2791", reference.d.toString(), reference.n.toString()),
  ],
];
function Challenge({ definition }: { definition: string[] }) {
  const identity = useIdentity();
  const storageKey = identity
    ? `cipherlab-challenge-v1:${identity.id}:${definition[0]}`
    : null;
  const [answer, setAnswer] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [done, setDone] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    if (!storageKey) return;
    queueMicrotask(() => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
        if (
          stored &&
          Number.isSafeInteger(stored.attempts) &&
          stored.attempts >= 0 &&
          typeof stored.done === "boolean"
        ) {
          setAttempts(stored.attempts);
          setDone(stored.done);
        }
      } catch {
        setStorageError("Local challenge history is unavailable.");
      }
      setLoaded(storageKey);
    });
  }, [storageKey]);
  return (
    <article className="panel stack">
      <h2>{definition[0]}</h2>
      <p>{definition[1]}</p>
      <label>
        Your answer
        <input
          value={answer}
          maxLength={30}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </label>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <button
          disabled={!!storageKey && loaded !== storageKey}
          onClick={() => {
            const correct = answer.trim().toLowerCase() === definition[3];
            const next = { attempts: attempts + 1, done: done || correct };
            setAttempts(next.attempts);
            setDone(next.done);
            if (storageKey) {
              try {
                localStorage.setItem(storageKey, JSON.stringify(next));
                setStorageError("");
              } catch {
                setStorageError("Local challenge history could not be saved.");
              }
            }
            setFeedback(
              correct
                ? "Correct. " + definition[2]
                : "Try again. " + definition[2],
            );
          }}
        >
          Check answer
        </button>
        <button onClick={() => setFeedback(definition[2])}>Hint</button>
        <button
          onClick={() =>
            setFeedback(`Solution: ${definition[3]}. ${definition[2]}`)
          }
        >
          Show solution
        </button>
      </div>
      <p role="status">
        {done ? "Completed. " : ""}Attempts: {attempts}. {feedback}
      </p>
      {storageError && <p role="alert">{storageError}</p>}
    </article>
  );
}
export function Challenges() {
  const path = usePathname();
  const identity = useIdentity();
  const account = identity?.id;
  const [completed, setCompleted] = useState<string[]>([]);
  const [historyUnavailable, setHistoryUnavailable] = useState(false);
  useEffect(() => {
    if (!account) return;
    queueMicrotask(() => {
      try {
        setCompleted(
          topologyChallenges
            .filter(
              ([id]) =>
                localStorage.getItem(topologyChallengeKey(account, id)) ===
                "completed",
            )
            .map(([id]) => id),
        );
      } catch {
        setHistoryUnavailable(true);
      }
    });
  }, [account]);
  return (
    <section className="stack">
      <div
        className="row"
        style={{ justifyContent: "space-between", alignItems: "flex-start" }}
      >
        <p>Complete each objective with a working virtual experiment.</p>
        <Link className="button" href={path.replace(/challenges$/, "learn")}>
          Return to Learn
        </Link>
      </div>
      <div
        className="challenge-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "16px",
        }}
      >
        {challenges.map((definition) => (
          <Challenge key={definition[0]} definition={definition} />
        ))}
      </div>
      <section className="panel stack">
        <h2>Topology challenges</h2>
        {historyUnavailable && (
          <p role="alert">Local topology challenge history is unavailable.</p>
        )}
        {topologyChallenges.map(([id, title, description]) => (
          <article className="recommendation" key={id}>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
              {completed.includes(id) && (
                <p className="status">Completed on this browser</p>
              )}
            </div>
            <Link
              className="button"
              aria-label={`Start challenge: ${title}`}
              href={`${path.replace(/challenges$/, "sandbox")}?challenge=${id}`}
            >
              Start challenge
            </Link>
          </article>
        ))}
      </section>
    </section>
  );
}
