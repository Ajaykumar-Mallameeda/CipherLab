"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useIdentity } from "@/components/identity-context";
import { defaultDraft, experimentTransfer, lessonPath, sceneIntent, transferLink, validScene, type RsaDraft } from "@/lib/experiment-transfer";
import type { WorkbenchEvent } from "../../../../packages/contracts/workbench";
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
  const user = useIdentity();
  const account = user?.id;
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const intent = sceneIntent(pathname, new URLSearchParams(search.toString()));
  const [resume, setResume] = useState("start");
  const activeScene = intent ?? resume;
  const sceneIndex = Math.max(0, rsaScenes.findIndex(({ slug }) => slug === activeScene));
  const [localReviewed, setLocalReviewed] = useState<Set<string>>(() => new Set());
  const [records, setRecords] = useState<Progress[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [draft, setDraft] = useState<RsaDraft>(defaultDraft);
  const [bits, setBits] = useState(6);
  const [loaded, setLoaded] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [runEvent, setRunEvent] = useState<WorkbenchEvent>();
  const [pendingReview, setPendingReview] = useState("");
  const [trustCase, setTrustCase] = useState<Scenario>("normal");
  const [trustVerdict, setTrustVerdict] = useState<
    "trusted" | "rejected" | undefined
  >();
  const [playing, setPlaying] = useState(false);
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

  const completed = new Set(localReviewed);
  for (const record of records) {
    if (record.status !== "reviewed") continue;
    const lesson = lessons.find(({ id }) => id === record.lesson_id);
    if (lesson) completed.add(lesson.slug);
  }

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stored = JSON.parse(localStorage.getItem(`cipherlab-teaching-v1:${account}`) ?? "null");
        if (stored?.version === 1) {
          if (validScene(stored.scene)) setResume(stored.scene);
          if (stored.draft && Object.keys(defaultDraft).every(key => typeof stored.draft[key] === "string" && /^\d{0,9}$/.test(stored.draft[key]))) {
            const {p,q,e,m} = stored.draft;
            setDraft({p,q,e,m});
          }
          if (Number.isInteger(stored.bits) && stored.bits >= 3 && stored.bits <= 8) setBits(stored.bits);
          if (Array.isArray(stored.answers) && stored.answers.length === 3 &&
            stored.answers.every((value: unknown) => typeof value === "number" && [-1, 0, 1, 2].includes(value))) setAnswers(stored.answers);
          if (validScene(stored.pendingReview)) {
            setPendingReview(stored.pendingReview);
            setLocalReviewed(new Set([stored.pendingReview]));
            setSyncError("Review pending server sync.");
          }
        } else if (stored === null && account) {
          const legacy = JSON.parse(localStorage.getItem(`cipherlab-wise-unified-v1:${account}`) ?? "null");
          if (legacy?.version === 1 && legacy.lesson) {
            const { index, draft: prior } = legacy.lesson;
            if (Number.isInteger(index) && rsaScenes[index]) setResume(rsaScenes[index].slug);
            const started = index > 0 || legacy.lesson.done?.length > 0 ||
              (prior && [prior.p, prior.q, prior.e, prior.message, prior.bits].join(",") !== "5,11,3,7,4");
            if (started && prior && ["p", "q", "e", "message"].every(key => typeof prior[key] === "string" && /^\d{1,9}$/.test(prior[key]))) {
              setDraft({p: prior.p, q: prior.q, e: prior.e, m: prior.message});
              if (/^[3-8]$/.test(prior.bits)) setBits(Number(prior.bits));
            }
          }
        }
      } catch {
        // A fresh, visible draft is available if browser storage cannot be read.
      }
      setLoaded(true);
    });
    api<Lesson[]>("/modules/rsa/lessons")
      .then(value => { if (active) setLessons(value); })
      .catch(() => { if (active) setSyncError("Lesson metadata unavailable."); });
    api<Progress[]>("/progress?domain=cryptography")
      .then(value => {
        if (!active) return;
        setRecords(value);
        const scored = value.find(record => record.assessment_score != null);
        if (scored) setAssessmentScore(prior => prior ?? scored.assessment_score ?? null);
      })
      .catch(() => { if (active) setSyncError("Saved progress unavailable."); });
    return () => { active = false; };
  }, [account]);

  useEffect(() => {
    if (!account || !loaded) return;
    try {
      localStorage.setItem(`cipherlab-teaching-v1:${account}`, JSON.stringify({
        version: 1, scene: activeScene, draft, bits, answers, pendingReview,
      }));
    } catch {
      // The active draft remains available for this visit.
    }
  }, [account, activeScene, answers, bits, draft, loaded, pendingReview]);

  function clearResult() {
    setOpOutput("");
    setOpError("");
    setRunEvent(undefined);
    setTrustVerdict(undefined);
  }

  function sendExperiment(target: "studio" | "sandbox") {
    try {
      if (!account || !loaded) throw new Error("Wait for your learning draft to load before transferring.");
      router.push(transferLink(account, experimentTransfer(draft, bits, "teaching", target, scene.slug)));
    } catch (error) {
      setOpError((error as Error).message);
    }
  }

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

  const goToScene = useCallback((index: number) => {
    const next = rsaScenes[Math.max(0, Math.min(rsaScenes.length - 1, index))].slug;
    if (next !== activeScene) window.history.pushState(null, "", lessonPath(next));
    setOpOutput("");
    setOpError("");
    setRunEvent(undefined);
    setSelected(undefined);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, [activeScene]);

  // Optional guided auto-advance when playing
  useEffect(() => {
    if (!playing) {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
      return;
    }
    speak(`${scene.title}. ${opOutput && runEvent?.operation === scene.slug ? opOutput : scene.captionIdle}`);
    if (guided && sceneIndex < rsaScenes.length - 1) {
      autoTimer.current = window.setTimeout(() => {
        goToScene(sceneIndex + 1);
      }, 4500 / speed);
    }
    return () => {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
    };
  }, [playing, sceneIndex, speed, guided, scene.title, scene.captionIdle, scene.slug, opOutput, runEvent, speak, goToScene]);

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
        goToScene(sceneIndex + 1);
      } else if (e.key === "ArrowLeft") {
        goToScene(sceneIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToScene, sceneIndex]);

  async function markLessonReviewed(slug: string) {
    setLocalReviewed(previous => new Set([...previous, slug]));
    try {
      const available = lessons.length ? lessons : await api<Lesson[]>("/modules/rsa/lessons");
      if (!lessons.length) setLessons(available);
      const lesson = available.find((l) => l.slug === slug);
      if (!lesson) throw new Error("Lesson metadata unavailable.");
      await api(`/progress/${lesson.id}`, {method: "PUT", body: JSON.stringify({status: "reviewed"})});
      setPendingReview("");
      setSyncError("");
    } catch {
      setPendingReview(slug);
      setSyncError("Review recorded for this visit. Sync failed.");
    }
  }

  async function runSceneOperation() {
    setBusy(true);
    const runId = crypto.randomUUID();
    setRunEvent({version: 1, runId, sequence: 1, operation: scene.slug, state: "running"});
    setOpOutput("");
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
      setRunEvent({version: 1, runId, sequence: 2, operation: scene.slug, state: "completed"});
      await markLessonReviewed(scene.slug);
    } catch (err) {
      const reason = (err as Error).message;
      setRunEvent({version: 1, runId, sequence: 2, operation: scene.slug, state: "failed", reason});
      setOpError(reason);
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
    <div className={`vt-shell ${navCollapsed ? "vt-nav-collapsed" : ""}`} data-execution-state={runEvent?.operation === scene.slug ? runEvent.state : computed.data ? "ready" : "invalid"}>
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
            <button type="button" className="vt-pb-chip" disabled={!loaded} onClick={() => sendExperiment("studio")}>
              Studio
            </button>
            <button type="button" className="vt-pb-chip" disabled={!loaded} onClick={() => sendExperiment("sandbox")}>
              Sandbox
            </button>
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
            completed={runEvent?.operation === scene.slug && runEvent.state === "completed"}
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
                      disabled={!loaded}
                        onChange={(e) => {
                          clearResult();
                          setDraft((d) => ({ ...d, p: e.target.value }));
                        }}
                      />
                    </label>
                    <label>
                      Prime q
                      <input
                        value={draft.q}
                      disabled={!loaded}
                        onChange={(e) => {
                          clearResult();
                          setDraft((d) => ({ ...d, q: e.target.value }));
                        }}
                      />
                    </label>
                    <label>
                      Bits
                      <select
                        value={bits}
                        disabled={!loaded}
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
                      disabled={!loaded}
                      onClick={() => {
                        const list = primeChoices(bits);
                        const i = Math.floor(Math.random() * list.length);
                        clearResult();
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
                      disabled={!loaded}
                      onChange={(e) => {
                        clearResult();
                          setDraft((d) => ({ ...d, e: e.target.value }));
                      }}
                    />
                  </label>
                )}

                {scene.slug === "encrypt" && (
                  <label>
                    Plaintext m
                    <input
                      value={draft.m}
                      disabled={!loaded}
                      onChange={(e) => {
                        clearResult();
                          setDraft((d) => ({ ...d, m: e.target.value }));
                      }}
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
                  disabled={busy || !loaded}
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
                {syncError && (
                  <p className="vt-formula-box" role="status">
                    {syncError} {pendingReview && (
                      <button type="button" onClick={() => void markLessonReviewed(pendingReview)}>Retry progress sync</button>
                    )}
                  </p>
                )}
                {opOutput && runEvent?.operation === scene.slug && runEvent.state === "completed" && (
                  <div className="vt-formula-box" role="status" data-execution-state={runEvent.state} data-run-id={runEvent.runId}>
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
