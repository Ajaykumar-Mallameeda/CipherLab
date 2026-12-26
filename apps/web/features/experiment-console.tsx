"use client";
import React, { useState } from "react";
import type { rsaExperiment } from "../../../packages/crypto-education";
import { experimentStages } from "../../../packages/crypto-education/scenarios";

type Result = ReturnType<typeof rsaExperiment>;
export function ExperimentConsole({
  result,
  step,
  trust,
  difference,
  error,
  onJump,
}: {
  result?: Result;
  step: number;
  trust: string;
  difference?: { stage: number; message: string; rejected: boolean };
  error: string;
  onJump: (stage: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [node, setNode] = useState("");
  const [status, setStatus] = useState("");
  const [cleared, setCleared] = useState<{
    result: Result | undefined;
    stage: number;
  }>();
  const descriptions = result
    ? [
        `Validated distinct primes ${result.p} and ${result.q}.`,
        `n = ${result.n}, φ(n) = ${result.phi}.`,
        `e = ${result.e}; gcd(e, φ(n)) = 1.`,
        `Instructor inspection: private exponent d = ${result.d}.`,
        `Bob shares (${result.e}, ${result.n}) with Alice.`,
        `Alice calculates ciphertext ${result.ciphertext}.`,
        `Ciphertext ${result.ciphertext} travels to Bob.`,
        `Bob recovers ${result.recovered}.`,
        trust || "Certificate verification pending.",
      ]
    : [];
  const nodes = [
    "Bob",
    "Bob",
    "Bob",
    "Bob",
    "Bob → Alice",
    "Alice",
    "Alice → Bob",
    "Bob",
    "CA → Alice",
  ];
  const events = descriptions.map((message, stage) => ({
    stage,
    message,
    node: nodes[stage],
    status:
      stage === 8 && trust.includes("pending")
        ? "pending"
        : stage === 8 && /Rejected|unavailable/i.test(trust)
          ? "error"
          : "ok",
  }));
  if (difference)
    events.push({
      stage: difference.stage,
      message: difference.message,
      node:
        difference.stage === 6 ? "Alice → Bob → Eve" : nodes[difference.stage],
      status: difference.rejected ? "error" : "changed",
    });
  const visible = events
    .filter(
      (event) =>
        event.stage <= step &&
        (!cleared ||
          cleared.result !== result ||
          event.stage > cleared.stage) &&
        (!node || event.node.includes(node)) &&
        (!status || event.status === status) &&
        `${experimentStages[event.stage]} ${event.message}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => a.stage - b.stage);
  return (
    <section className="panel stack">
      <h2>Execution console</h2>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <label>
          Filter events
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Node
          <select
            value={node}
            onChange={(event) => setNode(event.target.value)}
          >
            {["", "Alice", "Bob", "Eve", "CA"].map((value) => (
              <option key={value} value={value}>
                {value || "Any"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {["", "ok", "changed", "error", "pending"].map((value) => (
              <option key={value} value={value}>
                {value || "Any"}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => setCleared({ result, stage: step })}>
          Clear log
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {visible.length ? (
        visible.map((event, index) => (
          <details key={`${event.stage}-${index}`}>
            <summary>
              {event.stage + 1}. {experimentStages[event.stage]} ·{" "}
              {event.status}
            </summary>
            <p>{event.node}</p>
            <p>{event.message}</p>
            <button onClick={() => onJump(event.stage)}>Jump to stage</button>
          </details>
        ))
      ) : (
        <p>No events at this stage.</p>
      )}
    </section>
  );
}
