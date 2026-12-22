"use client";
import { useState } from "react";
import Link from "next/link";
import type { Lesson, Progress } from "@/lib/types";
import { api } from "@/lib/api";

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
  ["primes", "Choose two primes"],
  ["modulus", "Calculate the modulus"],
  ["totient", "Calculate Euler’s totient"],
  ["exponent", "Choose a public exponent"],
  ["inverse", "Derive the private exponent"],
  ["keys", "Assemble the key pair"],
  ["share", "Share Bob’s public key"],
  ["encrypt", "Encrypt a message"],
  ["send", "Send the ciphertext"],
  ["decrypt", "Decrypt and verify"],
  ["authority", "Request a certificate"],
  ["trust", "Verify certificate trust"],
  ["assessment", "Test your understanding"],
  ["summary", "Review your results"],
];
const actors = [
  {
    name: "Alice",
    role: "Sender",
    fields: [
      ["Plaintext", "Message m"],
      ["Public key", "Bob’s shareable key"],
    ],
    detail:
      "Alice encrypts using Bob’s public key (e, n). She never needs Bob’s private key.",
  },
  {
    name: "Bob",
    role: "Recipient",
    fields: [
      ["Ciphertext", "Awaiting delivery"],
      ["Private key", "Stays with Bob"],
    ],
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
  const [index, setIndex] = useState(initial === "actors" ? 1 : 0);
  const [inspected, setInspected] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>();
  const [progress, setProgress] = useState(records);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scene = scenes[index];
  const lesson = lessons.find((item) => item.slug === scene[0]);
  const reviewed = progress.some(
    (record) => record.lesson_id === lesson?.id && record.status === "reviewed",
  );
  function go(next: number) {
    setIndex(next);
    setInspected([]);
    setSelected(undefined);
    setError("");
  }
  function inspect(name: string) {
    setSelected(name);
    setInspected((previous) => [...new Set([...previous, name])]);
  }
  async function complete() {
    if (!lesson || inspected.length < 2) return;
    setBusy(true);
    try {
      const saved = await api<Progress>(`/progress/${lesson.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: "reviewed" }),
      });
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
        <Link href={`/workspace/${domain}`}>Dashboard</Link> ›{" "}
        <Link href={`/workspace/${domain}/learn`}>Learning Paths</Link> › RSA
      </nav>
      <h1>RSA &amp; PKI laboratory</h1>
      <p>Generate keys, exchange a message, and verify a certificate.</p>
      <div className="lesson-columns">
        <section className="workbench">
          <figure className="instrument">
            <figcaption>
              <strong>Communication channel</strong>
              <button className="ghost" onClick={() => go(index)}>
                ↻ Replay
              </button>
            </figcaption>
            <div className="channel-canvas">
              <div className="actor-grid">
                {actors.map((actor) => (
                  <div className="actor" key={actor.name}>
                    <button
                      className="actor-node"
                      aria-pressed={selected === actor.name}
                      onClick={() => inspect(actor.name)}
                    >
                      <strong>{actor.name}</strong>
                      <code>{actor.role}</code>
                    </button>
                    {actor.fields.map(([label, value]) => (
                      <div className="actor-field" key={label}>
                        <strong>{label}</strong>
                        <code>{value}</code>
                      </div>
                    ))}
                    <strong>
                      {actor.name === "Alice"
                        ? "Sender boundary"
                        : "Recipient boundary"}
                    </strong>
                    <small>{actor.name}’s workspace</small>
                  </div>
                ))}
                <div
                  className="channel-path"
                  aria-label="Public key travels to Alice, ciphertext travels to Bob"
                >
                  <span>Message channel</span>
                  <svg viewBox="0 0 240 90" aria-hidden="true">
                    <path
                      d="M4 22H232l-8 -5m8 5-8 5M236 67H8l8 -5m-8 5 8 5"
                      fill="none"
                      stroke="currentColor"
                    />
                    <text x="120" y="15" textAnchor="middle">
                      Ciphertext →
                    </text>
                    <text x="120" y="58" textAnchor="middle">
                      ← Public key
                    </text>
                  </svg>
                </div>
              </div>
            </div>
            <div className="instrument-foot" role="status">
              ●{" "}
              {selected
                ? `${selected} selected`
                : "Select a node to inspect it"}
            </div>
          </figure>
          <section className="panel operation">
            <h2>Explore the key roles</h2>
            <p>Inspect Alice and Bob to complete this orientation step.</p>
            <button
              className="primary"
              disabled={busy || reviewed || !lesson || inspected.length < 2}
              onClick={complete}
            >
              {reviewed ? "Orientation reviewed" : "Complete orientation step"}
            </button>
            {error && <p role="alert">{error}</p>}
          </section>
        </section>
        <aside className="panel inspector">
          <small>Orientation</small>
          <h2>{scene[1]}</h2>
          <strong>{scene[2]}</strong>
          <p>{scene[3]}</p>
          {selected && (
            <section aria-live="polite">
              <h3>{selected}</h3>
              <p>{actors.find((actor) => actor.name === selected)?.detail}</p>
              <code>
                {selected === "Alice" ? "c = mᵉ mod n" : "m = cᵈ mod n"}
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
            title={i < 2 ? title : `${title} · P2 pending`}
            aria-label={`${i + 1}. ${title}${i > 1 ? " (pending)" : ""}`}
            aria-current={index === i ? "step" : undefined}
            disabled={i > 1}
            onClick={() => go(i)}
          >
            {String(i + 1).padStart(2, "0")}
          </button>
        ))}
      </nav>
      <div className="scene-footer">
        <span>Step {index + 1} of 16 · 14 pending</span>
        <div className="row">
          <button disabled={index === 0 || busy} onClick={() => go(0)}>
            ← Previous
          </button>
          <button
            className="primary"
            disabled={index === 1 || busy}
            onClick={() => go(1)}
          >
            Next →
          </button>
        </div>
      </div>
    </main>
  );
}
