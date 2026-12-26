"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  isPrime,
  primeChoices,
  rsaExperiment,
} from "../../../../packages/crypto-education";
import {
  verifyCertificate,
  type Scenario,
} from "../../../../packages/crypto-education/scenarios";
import { api } from "@/lib/api";
import type { Lesson, Progress } from "@/lib/types";
import { rsaScenes } from "./scene-registry";
import { TeachingCanvas, type TeachingValues } from "./TeachingCanvas";
import "./teaching.css";

const quizQuestions = [
  {
    prompt: "Which key should Alice use to encrypt a message for Bob?",
    options: ["Bob’s public key", "Bob’s private key", "The CA’s public key"],
    answer: 0,
    hint: "Anyone may use the public key to lock a message for its owner.",
  },
  {
    prompt: "Which key must Bob keep strictly private?",
    options: [
      "The public exponent e",
      "The modulus n",
      "The private exponent d",
    ],
    answer: 2,
    hint: "Only the private exponent reverses encryption.",
  },
  {
    prompt: "What does a trusted certificate primarily confirm?",
    options: [
      "Message secrecy without keys",
      "Binding between Bob’s identity and his public key",
      "That the network path cannot be observed",
    ],
    answer: 1,
    hint: "Certificates authenticate key ownership.",
  },
];

export function VisualTeachingWorkspace() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(() => new Set());
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [draft, setDraft] = useState({
    p: "61",
    q: "53",
    e: "17",
    m: "65",
  });
  const [bits, setBits] = useState(6);
  const [trustCase, setTrustCase] = useState<Scenario>("normal");
  const [trustVerdict, setTrustVerdict] = useState<
    "trusted" | "rejected" | undefined
  >();
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [guided, setGuided] = useState(true);
  const [captions, setCaptions] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [tab, setTab] = useState<"explain" | "inspect" | "scenes">("explain");
  const [selected, setSelected] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [opOutput, setOpOutput] = useState("");
  const [opError, setOpError] = useState("");
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const [assessmentScore, setAssessmentScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const autoTimer = useRef<number | null>(null);

  const scene = rsaScenes[sceneIndex];

  // Load lesson metadata & progress from backend (gracefully falls back offline)
  useEffect(() => {
    api<Lesson[]>("/modules/rsa/lessons")
      .then(setLessons)
      .catch(() => {});
    api<Progress[]>("/progress?domain=cryptography")
      .then((records) => {
        const done = new Set<string>();
        for (const r of records) {
          if (r.assessment_score != null) setAssessmentScore(r.assessment_score);
          if (r.status === "reviewed") done.add(r.lesson_id);
        }
        // Map reviewed lesson IDs to slugs once lessons arrive
        if (done.size) {
          setLessons((curr) => {
            const matched = new Set<string>();
            for (const l of curr) {
              if (done.has(l.id)) matched.add(l.slug);
            }
            if (matched.size) setCompleted((prev) => new Set([...prev, ...matched]));
            return curr;
          });
        }
      })
      .catch(() => {});
  }, []);

  // Live computed RSA values (never hardcoded!)
  const computed = useMemo(() => {
    try {
      return {
        data: rsaExperiment(draft.p, draft.q, draft.e, draft.m),
        error: "",
      };
    } catch (err) {
      return { data: undefined, error: (err as Error).message };
    }
  }, [draft]);

  const teachingValues: TeachingValues = useMemo(() => {
    const c = computed.data;
    return {
      p: c?.p.toString() ?? draft.p,
      q: c?.q.toString() ?? draft.q,
      n: c?.n.toString(),
      phi: c?.phi.toString(),
      e: c?.e.toString() ?? draft.e,
      d: c?.d.toString(),
      publicKey: c ? `(${c.e}, ${c.n})` : undefined,
      privateKey: c ? `(${c.d}, ${c.n})` : undefined,
      message: draft.m,
      ciphertext: c?.ciphertext,
      recovered: c?.recovered,
      caIssuer: "Local ECDSA P-256",
      trustVerdict,
    };
  }, [computed.data, draft, trustVerdict]);

  // Optional user-initiated Web Speech narration
  const speak = useCallback(
    (text: string) => {
      if (
        !voiceOn ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      )
        return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = Math.min(1.5, Math.max(0.7, speed));
        window.speechSynthesis.speak(utter);
      } catch {
        // Gracefully ignore unavailable speech synthesis
      }
    },
    [voiceOn, speed],
  );

  // Stop speech & timer on unmount
  useEffect(() => {
    return () => {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Optional guided auto-advance when playing
  useEffect(() => {
    if (!playing) {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
      return;
    }
    speak(`${scene.title}. ${scene.captionActive}`);
    if (guided && sceneIndex < rsaScenes.length - 1) {
      autoTimer.current = window.setTimeout(() => {
        setSceneIndex((i) => Math.min(rsaScenes.length - 1, i + 1));
      }, 4500 / speed);
    }
    return () => {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
    };
  }, [playing, sceneIndex, speed, guided, scene.title, scene.captionActive, speak]);

  function goToScene(index: number) {
    setSceneIndex(Math.max(0, Math.min(rsaScenes.length - 1, index)));
    setOpOutput("");
    setOpError("");
    setSelected(undefined);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  // Classroom keyboard shortcuts: Space play/pause, ←/→ step scenes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName)
      )
        return;
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "ArrowRight") {
        setSceneIndex((i) => Math.min(rsaScenes.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setSceneIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function markLessonReviewed(slug: string) {
    setCompleted((prev) => new Set([...prev, slug]));
    const lesson = lessons.find((l) => l.slug === slug);
    if (!lesson) return;
    try {
      await api(`/progress/${lesson.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: "reviewed" }),
      });
    } catch {
      // Keep local completion visible when offline
    }
  }

  async function runSceneOperation() {
    setBusy(true);
    setOpError("");
    try {
      if (scene.slug === "primes") {
        if (!/^\d{1,9}$/.test(draft.p) || !/^\d{1,9}$/.test(draft.q))
          throw new Error("Enter whole-number primes.");
        const p = BigInt(draft.p),
          q = BigInt(draft.q);
        if (!isPrime(p) || !isPrime(q) || p === q)
          throw new Error("Choose two distinct prime numbers.");
        setOpOutput(`p = ${p}, q = ${q}`);
      } else if (scene.kind === "trust") {
        const res = rsaExperiment(draft.p, draft.q, draft.e, draft.m);
        const check = await verifyCertificate(
          scene.slug === "authority" ? "normal" : trustCase,
          `(${res.e}, ${res.n})`,
        );
        setTrustVerdict(check.trusted ? "trusted" : "rejected");
        setOpOutput(
          `${check.trusted ? "Trusted" : "Rejected"} · ${check.record.issuer} · ${check.record.subject}`,
        );
      } else if (scene.slug === "assessment") {
        if (answers.some((a) => a < 0))
          throw new Error("Answer all three questions before submitting.");
        const lesson = lessons.find((l) => l.slug === "assessment");
        if (lesson) {
          const saved = await api<Progress>(`/progress/${lesson.id}/assessment`, {
            method: "POST",
            body: JSON.stringify({ answers }),
          });
          setAssessmentScore(saved.assessment_score ?? 0);
          setOpOutput(`Score recorded: ${saved.assessment_score ?? 0} / 3`);
        } else {
          const localScore = answers.reduce(
            (acc, ans, i) => acc + (ans === quizQuestions[i].answer ? 1 : 0),
            0,
          );
          setAssessmentScore(localScore);
          setOpOutput(`Checked locally: ${localScore} / 3`);
        }
      } else {
        const res = rsaExperiment(draft.p, draft.q, draft.e, draft.m);
        const map: Record<string, string> = {
          modulus: `n = ${res.p} × ${res.q} = ${res.n}`,
          totient: `φ(n) = (${res.p} − 1)(${res.q} − 1) = ${res.phi}`,
          exponent: `gcd(${res.e}, ${res.phi}) = 1`,
          inverse: `d = ${res.d}`,
          keys: `Public (${res.e}, ${res.n}) · Private (${res.d}, ${res.n})`,
          share: `Bob → Alice: (${res.e}, ${res.n})`,
          encrypt: `c = ${draft.m}^${res.e} mod ${res.n} = ${res.ciphertext}`,
          send: `Alice → Bob: ${res.ciphertext}`,
          decrypt: `m′ = ${res.recovered} (${res.recovered === String(BigInt(draft.m)) ? "verified" : "mismatch"})`,
          summary: `p=${res.p}, q=${res.q}, n=${res.n}, e=${res.e}, d=${res.d}, c=${res.ciphertext}, m′=${res.recovered}`,
        };
        setOpOutput(map[scene.slug] ?? "Step completed.");
      }
      setPlaying(true);
      await markLessonReviewed(scene.slug);
    } catch (err) {
      setOpError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const filteredScenes = rsaScenes.filter((s) =>
    `${s.title} ${s.shortTitle} ${s.category}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  const completedCount = Math.min(rsaScenes.length, completed.size);
  const pct = Math.round((completedCount / rsaScenes.length) * 100);
  const voiceSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  return (
    <div className={`vt-shell ${navCollapsed ? "vt-nav-collapsed" : ""}`}>
      {/* Left Curriculum Navigator */}
      <aside className="vt-curriculum" aria-label="Curriculum navigator">
        <div className="vt-course-head">
          <div className="vt-course-row">
            <h2>Cryptography</h2>
            <button
              type="button"
              className="vt-pb-chip"
              aria-label="Collapse curriculum"
              onClick={() => setNavCollapsed(true)}
            >
              ‹
            </button>
          </div>
          <span className="vt-course-meta">
            {completedCount} / {rsaScenes.length} scenes reviewed
          </span>
          <div className="vt-progress-track" aria-hidden="true">
            <div className="vt-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <input
          type="search"
          className="vt-search-input"
          placeholder="Search concepts…"
          aria-label="Search curriculum scenes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="vt-chapter">
          <div className="vt-chapter-title">Asymmetric · RSA</div>
          {filteredScenes.map((s) => {
            const idx = s.number - 1;
            const isCurr = idx === sceneIndex;
            const isDone = completed.has(s.slug);
            return (
              <button
                key={s.slug}
                type="button"
                className="vt-chapter-item"
                aria-current={isCurr ? "step" : undefined}
                onClick={() => goToScene(idx)}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                  <span
                    className={`vt-scene-dot ${isDone ? "done" : isCurr ? "active" : ""}`}
                    aria-hidden="true"
                  >
                    {isDone ? "✓" : s.number}
                  </span>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {s.shortTitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="vt-chapter">
          <div className="vt-chapter-title">Planned chapters</div>
          <button type="button" className="vt-chapter-item" disabled>
            Symmetric Cryptography
          </button>
          <button type="button" className="vt-chapter-item" disabled>
            Hashing &amp; Signatures
          </button>
        </div>
      </aside>

      {/* Center Visual Teaching Area */}
      <main className="vt-center">
        <header className="vt-lesson-bar">
          <div>
            <p className="vt-breadcrumb">
              Cryptography › Asymmetric Cryptography › RSA ·{" "}
              {scene.category}
            </p>
            <h1>{scene.title}</h1>
          </div>
          <div className="vt-header-actions">
            {navCollapsed && (
              <button
                type="button"
                className="vt-pb-chip"
                onClick={() => setNavCollapsed(false)}
              >
                Curriculum
              </button>
            )}
            <Link
              className="vt-pb-chip"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              href="/workspace/cryptography"
            >
              Dashboard
            </Link>
            <Link
              className="vt-pb-chip"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              href="/workspace/cryptography/studio"
            >
              Studio
            </Link>
            <Link
              className="vt-pb-chip"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              href={`/workspace/cryptography/sandbox?p=${draft.p}&q=${draft.q}&e=${draft.e}&m=${draft.m}`}
            >
              Sandbox
            </Link>
            <Link
              className="vt-pb-chip"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              href="/dashboard"
            >
              Domains
            </Link>
          </div>
        </header>

        {/* Unified Floating Center Card: Canvas + Timeline + Playback Bar (Pic-3) */}
        <div className="vt-center-card">
          <TeachingCanvas
            scene={scene}
            values={teachingValues}
            playing={playing}
            completed={completed.has(scene.slug)}
            showCaptions={captions}
            selected={selected}
            onSelect={(name) => {
              setSelected(name);
              setTab("inspect");
            }}
            onTogglePlay={() => setPlaying((p) => !p)}
            isFullscreen={fullscreen}
            onToggleFullscreen={() => setFullscreen((f) => !f)}
            speed={speed}
          />

          {/* Horizontal 16-Scene Timeline */}
          <div className="vt-timeline-wrap">
            <nav className="vt-timeline" aria-label="Lesson scene timeline">
              {rsaScenes.map((s) => {
                const idx = s.number - 1;
                const isCurr = idx === sceneIndex;
                const isDone = completed.has(s.slug);
                return (
                  <button
                    key={s.slug}
                    type="button"
                    className={`vt-tstep ${isDone ? "done" : ""}`}
                    aria-current={isCurr ? "step" : undefined}
                    aria-label={`Scene ${s.number}: ${s.title}`}
                    onClick={() => goToScene(idx)}
                  >
                    <span className="vt-tstep-circle">
                      {isDone ? "✓" : s.number}
                    </span>
                    <span>{s.shortTitle}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Unified Single-Row Playback Controller Bar */}
          <div className="vt-playback-bar" aria-label="Playback controls">
            <div className="vt-pb-group">
              <button
                type="button"
                className="vt-pb-chip"
                disabled={sceneIndex === 0}
                onClick={() => goToScene(sceneIndex - 1)}
              >
                ← Prev
              </button>
              <span style={{ fontSize: "11.5px", fontWeight: 700, whiteSpace: "nowrap" }}>
                {sceneIndex + 1}/{rsaScenes.length}
              </span>
              <button
                type="button"
                className="vt-play-circle"
                aria-label={playing ? "Pause animation" : "Play animation"}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "❚❚" : "▶"}
              </button>
              <button
                type="button"
                className="vt-pb-chip"
                aria-pressed={guided}
                onClick={() => setGuided((g) => !g)}
              >
                Guided
              </button>
            </div>

            <div className="vt-pb-group">
              <button
                type="button"
                className="vt-pb-chip"
                aria-pressed={captions}
                onClick={() => setCaptions((c) => !c)}
              >
                CC
              </button>
              {voiceSupported && (
                <button
                  type="button"
                  className="vt-pb-chip"
                  aria-pressed={voiceOn}
                  onClick={() => setVoiceOn((v) => !v)}
                >
                  {voiceOn ? "Voice on" : "Voice"}
                </button>
              )}
              <select
                className="vt-pb-select"
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={1.5}>1.5×</option>
                <option value={2}>2×</option>
              </select>
              <button
                type="button"
                className="vt-pb-chip"
                onClick={() => {
                  setPlaying(false);
                  requestAnimationFrame(() => setPlaying(true));
                }}
              >
                Replay
              </button>
              <button
                type="button"
                className="vt-pb-chip"
                onClick={() => setFullscreen((f) => !f)}
              >
                {fullscreen ? "Exit" : "Expand"}
              </button>
              <button
                type="button"
                className="button primary"
                style={{ minHeight: "30px", padding: "4px 12px", fontSize: "12px" }}
                disabled={sceneIndex === rsaScenes.length - 1}
                onClick={() => goToScene(sceneIndex + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Right Companion Panel: Explain | Inspect | Scenes */}
      <aside className="vt-companion" aria-label="Lesson companion panel">
        <div className="vt-tabs" role="tablist">
          {(["explain", "inspect", "scenes"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              className="vt-tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
            >
              {t === "explain"
                ? "Explain"
                : t === "inspect"
                  ? "Inspect"
                  : `Scenes · ${rsaScenes.length}`}
            </button>
          ))}
        </div>

        <div className="vt-companion-body">
          {tab === "explain" && (
            <>
              <div>
                <span className="vt-kicker-badge">{scene.category}</span>
                <h2 style={{ marginTop: "8px" }}>
                  Scene {scene.number} explanation
                </h2>
              </div>
              <p>{scene.explanation}</p>
              {scene.formula && (
                <div className="vt-formula-box">{scene.formula}</div>
              )}

              {/* Interactive Mathematical Controls */}
              <div className="vt-op-box">
                {scene.slug === "primes" && (
                  <div className="vt-op-row">
                    <label>
                      Prime p
                      <input
                        value={draft.p}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, p: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Prime q
                      <input
                        value={draft.q}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, q: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Bits
                      <select
                        value={bits}
                        onChange={(e) => setBits(Number(e.target.value))}
                      >
                        {[3, 4, 5, 6, 7, 8].map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="vt-pb-chip"
                      onClick={() => {
                        const list = primeChoices(bits);
                        const i = Math.floor(Math.random() * list.length);
                        setDraft((d) => ({
                          ...d,
                          p: String(list[i]),
                          q: String(list[(i + 1) % list.length]),
                        }));
                      }}
                    >
                      New primes
                    </button>
                  </div>
                )}

                {scene.slug === "exponent" && (
                  <label>
                    Public exponent e
                    <input
                      value={draft.e}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, e: e.target.value }))
                      }
                    />
                  </label>
                )}

                {scene.slug === "encrypt" && (
                  <label>
                    Plaintext m
                    <input
                      value={draft.m}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, m: e.target.value }))
                      }
                    />
                  </label>
                )}

                {scene.slug === "trust" && (
                  <label>
                    Trust scenario
                    <select
                      value={trustCase}
                      onChange={(e) => {
                        setTrustCase(e.target.value as Scenario);
                        setTrustVerdict(undefined);
                      }}
                    >
                      <option value="normal">Trusted certificate</option>
                      <option value="expired">Expired certificate</option>
                      <option value="untrusted">Untrusted issuer</option>
                      <option value="edited">Modified signature record</option>
                      <option value="substituted">Substituted public key</option>
                    </select>
                  </label>
                )}

                {scene.slug === "assessment" && (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {quizQuestions.map((q, qi) => (
                      <div key={q.prompt} style={{ display: "grid", gap: "5px" }}>
                        <strong style={{ fontSize: "13px" }}>
                          {qi + 1}. {q.prompt}
                        </strong>
                        {q.options.map((opt, oi) => (
                          <button
                            key={opt}
                            type="button"
                            className={`vt-quiz-option ${answers[qi] === oi ? "correct" : ""}`}
                            onClick={() =>
                              setAnswers((prev) =>
                                prev.map((v, idx) => (idx === qi ? oi : v)),
                              )
                            }
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="button primary"
                  style={{ width: "100%", borderRadius: "9999px" }}
                  disabled={busy}
                  onClick={() => void runSceneOperation()}
                >
                  {busy
                    ? "Computing…"
                    : scene.slug === "assessment"
                      ? "Submit knowledge check"
                      : scene.kind === "trust"
                        ? "Verify certificate"
                        : "Run & mark reviewed"}
                </button>
                {opOutput && (
                  <div className="vt-formula-box" role="status">
                    {opOutput}
                  </div>
                )}
                {opError && (
                  <p role="alert" style={{ color: "#a72027", fontWeight: 600 }}>
                    {opError}
                  </p>
                )}
                {assessmentScore !== null && scene.slug === "assessment" && (
                  <p role="status">
                    Recorded score: <strong>{assessmentScore} / 3</strong>
                  </p>
                )}
              </div>

              {/* Key Idea callout */}
              <section className="vt-key-idea">
                <strong>Key idea</strong>
                <p>{scene.keyIdea}</p>
              </section>

              {/* Learning Goals */}
              <div>
                <div className="vt-chapter-title" style={{ paddingLeft: 0 }}>
                  In this scene you will
                </div>
                <ul className="vt-goals">
                  {scene.learningGoals.map((g, i) => (
                    <li key={g}>
                      <span>{i + 1}</span>
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {tab === "inspect" && (
            <>
              <h2>{selected ?? "Select a participant or value"}</h2>
              <p>
                Click Alice, Bob, Eve, the Certificate Authority, or any math
                node inside the dark canvas to inspect its live role and values.
              </p>
              <div className="vt-op-box">
                <div>
                  <strong>Primes:</strong>{" "}
                  <code>
                    p = {draft.p}, q = {draft.q}
                  </code>
                </div>
                <div>
                  <strong>Modulus:</strong>{" "}
                  <code>n = {teachingValues.n ?? "—"}</code>
                </div>
                <div>
                  <strong>Totient:</strong>{" "}
                  <code>φ(n) = {teachingValues.phi ?? "—"}</code>
                </div>
                <div>
                  <strong>Public key:</strong>{" "}
                  <code>{teachingValues.publicKey ?? "—"}</code>
                </div>
                <div>
                  <strong>Private exponent (instructor):</strong>{" "}
                  <code>{teachingValues.d ?? "—"}</code>
                </div>
                <div>
                  <strong>Ciphertext:</strong>{" "}
                  <code>{teachingValues.ciphertext ?? "—"}</code>
                </div>
                <div>
                  <strong>Recovered:</strong>{" "}
                  <code>{teachingValues.recovered ?? "—"}</code>
                </div>
              </div>
            </>
          )}

          {tab === "scenes" && (
            <div style={{ display: "grid", gap: "8px" }}>
              {rsaScenes.map((s) => {
                const idx = s.number - 1;
                const isCurr = idx === sceneIndex;
                const isDone = completed.has(s.slug);
                return (
                  <button
                    key={s.slug}
                    type="button"
                    className="vt-scene-list-item"
                    aria-current={isCurr ? "step" : undefined}
                    onClick={() => {
                      goToScene(idx);
                      setTab("explain");
                    }}
                  >
                    <span
                      className={`vt-scene-dot ${isDone ? "done" : isCurr ? "active" : ""}`}
                    >
                      {isDone ? "✓" : s.number}
                    </span>
                    <div>
                      <strong style={{ display: "block", fontSize: "13px" }}>
                        {s.title}
                      </strong>
                      <span style={{ fontSize: "12px", color: "var(--body)" }}>
                        {s.objective}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
