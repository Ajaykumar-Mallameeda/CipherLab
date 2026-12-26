"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
import { MathematicsProof } from "./MathematicsProof";
import { proofEvents, sceneDescriptors, type RendererMode } from "./scene-model";
import "./teaching.css";

const SpatialProof = dynamic(() => import("./SpatialProof").then(module=>module.SpatialProof), {ssr:false, loading:()=> <p role="status" className="vt-spatial-loading">Loading spatial visualization...</p>});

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
  const [cursor, setCursor] = useState(-1);
  const [renderer, setRenderer] = useState<RendererMode>();
  const [fallbackMessage, setFallbackMessage] = useState("");
  const [speed, setSpeed] = useState(1);
  const [captions, setCaptions] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  useEffect(()=>{queueMicrotask(()=>setVoiceSupported("speechSynthesis" in window));},[]);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [tab, setTab] = useState<"explain" | "inspect">("explain");
  const [selected, setSelected] = useState<string | undefined>();
  const [opError, setOpError] = useState("");
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const [assessmentScore, setAssessmentScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const autoTimer = useRef<number | null>(null);
  const runToken = useRef(0);
  const expandButton = useRef<HTMLButtonElement>(null);

  const scene = rsaScenes[sceneIndex];
  const descriptor = sceneDescriptors[sceneIndex];
  const proofEnabled = search.get("hybrid") === "1" && descriptor.proof;
  const mode = renderer ?? descriptor.mode;
  const fallback = useCallback(()=>{
    setRenderer("isometric");
    setFallbackMessage("Spatial rendering unavailable. Isometric diagram selected; your event and inputs are preserved.");
  },[]);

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
    runToken.current++;
    setCursor(-1);
    setPlaying(false);
    setBusy(false);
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
    if (next !== activeScene) window.history.pushState(null, "", lessonPath(next)+(proofEnabled && sceneDescriptors.find(item=>item.id===next)?.proof ? "?hybrid=1" : ""));
    setCursor(-1);
    setRenderer(undefined);
    setFallbackMessage("");
    runToken.current++;
    setPlaying(false);
    setBusy(false);
    setOpError("");
    setRunEvent(undefined);
    setTrustVerdict(undefined);
    setSelected(undefined);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, [activeScene, proofEnabled]);

  const semanticEvents = useMemo(()=>proofEnabled && computed.data && runEvent?.operation===scene.slug && runEvent.state==="completed" ? proofEvents(scene.slug,computed.data,runEvent.runId) : [],[proofEnabled,computed.data,runEvent,scene.slug]);
  const activeSemanticEvent = semanticEvents[cursor];
  const activeEvent = activeSemanticEvent ?? (runEvent?.operation === scene.slug ? runEvent : undefined);
  const isPlaying = playing && activeEvent?.state === "completed";
  const activeCaption = activeEvent?.state === "failed" ? activeEvent.reason ?? "Operation failed" :
    activeEvent?.state === "completed" ? activeEvent.value ?? scene.captionActive :
    activeEvent?.state === "running" ? "Computing the current operation." : scene.captionIdle;

  // Playback duration controls visualization only. Calculations determine event outcomes.
  useEffect(() => {
    if (!isPlaying) {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      return;
    }
    speak(activeCaption);
    autoTimer.current = window.setTimeout(() => {
      if (proofEnabled && cursor < semanticEvents.length - 1) setCursor(value=>value+1);
      else setPlaying(false);
    }, (proofEnabled ? 2200 : 4500) / speed);
    return () => {
      if (autoTimer.current) window.clearTimeout(autoTimer.current);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [isPlaying, activeCaption, speed, speak, proofEnabled, cursor, semanticEvents.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && fullscreen) {
        setFullscreen(false);
        expandButton.current?.focus();
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, a, [role=button], [contenteditable=true]")) return;
      if (event.key === "ArrowRight") goToScene(sceneIndex + 1);
      if (event.key === "ArrowLeft") goToScene(sceneIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, goToScene, sceneIndex]);

  async function markLessonReviewed(slug: string) {
    setPendingReview(slug);
    setSyncError("Syncing review to your account.");
    try {
      const available = lessons.length ? lessons : await api<Lesson[]>("/modules/rsa/lessons");
      if (!lessons.length) setLessons(available);
      const lesson = available.find((l) => l.slug === slug);
      if (!lesson) throw new Error("Lesson metadata unavailable.");
      await api(`/progress/${lesson.id}`, {method: "PUT", body: JSON.stringify({status: "reviewed"})});
      setLocalReviewed(previous => new Set([...previous, slug]));
      setPendingReview("");
      setSyncError("");
    } catch {
      setPendingReview(slug);
      setSyncError("Review pending. Sync failed.");
    }
  }

  async function runSceneOperation(review = true, animate = false) {
    const token = ++runToken.current;
    if (scene.slug === "assessment" && !review) return;
    if (review && pendingReview && pendingReview !== scene.slug) {
      setSyncError("Sync the previous review before marking another scene.");
      return;
    }
    setPlaying(false);
    setCursor(-1);
    setBusy(true);
    const runId = crypto.randomUUID();
    setRunEvent({version: 1, runId, sequence: 1, operation: scene.slug, state: "running"});
    setOpError("");
    try {
      let output: string;
      if (scene.slug === "primes") {
        if (!/^\d{1,9}$/.test(draft.p) || !/^\d{1,9}$/.test(draft.q))
          throw new Error("Enter whole-number primes.");
        const p = BigInt(draft.p),
          q = BigInt(draft.q);
        if (!isPrime(p) || !isPrime(q) || p === q)
          throw new Error("Choose two distinct prime numbers.");
        output = `p = ${p}, q = ${q}`;
      } else if (scene.kind === "trust") {
        const res = rsaExperiment(draft.p, draft.q, draft.e, draft.m);
        const check = await verifyCertificate(
          scene.slug === "authority" ? "normal" : trustCase,
          `(${res.e}, ${res.n})`,
        );
        if (token !== runToken.current) return;
        setTrustVerdict(check.trusted ? "trusted" : "rejected");
        output = `${check.trusted ? "Trusted" : "Rejected"} - ${check.record.issuer} - ${check.record.subject}`;
      } else if (scene.slug === "assessment") {
        if (answers.some((a) => a < 0))
          throw new Error("Answer all three questions before submitting.");
        const lesson = lessons.find((l) => l.slug === "assessment");
        if (!lesson) throw new Error("Assessment metadata unavailable. Try again after reconnecting.");
        const saved = await api<Progress>(`/progress/${lesson.id}/assessment`, {
          method: "POST", body: JSON.stringify({ answers }),
        });
        if (token !== runToken.current) return;
        setAssessmentScore(saved.assessment_score ?? null);
        output = `Score recorded: ${saved.assessment_score ?? 0} / 3`;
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
        output = map[scene.slug] ?? (scene.slug === "start" ? `Bob owns private d = ${res.d}; Alice uses public (${res.e}, ${res.n}).` : `Alice sends ciphertext ${res.ciphertext} to Bob; the channel is observable.`);
      }
      if (token !== runToken.current) return;
      setRunEvent({version: 1, runId, sequence: 2, operation: scene.slug, state: "completed", value: output});
      if (proofEnabled) setCursor(0);
      if (animate) setPlaying(true);
      if (review) await markLessonReviewed(scene.slug);
    } catch (err) {
      if (token !== runToken.current) return;
      const reason = (err as Error).message;
      setRunEvent({version: 1, runId, sequence: 2, operation: scene.slug, state: "failed", reason});
      setOpError(reason);
    } finally {
      if (token === runToken.current) setBusy(false);
    }
  }

  function stepPlayback() {
    setPlaying(false);
    if (proofEnabled && semanticEvents.length) setCursor(value=>Math.min(semanticEvents.length-1,value+1));
    else void runSceneOperation(false);
  }

  function selectParticipant(name: string) {
    setSelected(name);
    setTab("inspect");
  }

  function togglePlayback() {
    if (isPlaying) setPlaying(false);
    else if (activeEvent?.state === "completed") setPlaying(true);
    else void runSceneOperation(false, true);
  }

  const completedCount = Math.min(rsaScenes.length, completed.size);
  const pct = Math.round((completedCount / rsaScenes.length) * 100);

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
          <div className="vt-progress-track" aria-hidden="true">
            <div className="vt-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="vt-chapter">
          <h3>Asymmetric Cryptography</h3>
          <p>RSA: 16 guided scenes</p>
          {[...new Set(rsaScenes.map(item=>item.category))].map(category => (
            <p key={category} className="vt-chapter-title" data-current={category===scene.category?"true":undefined}>{category}</p>
          ))}
          <button type="button" className="vt-pb-chip" onClick={()=>document.querySelector<HTMLButtonElement>('.vt-timeline [aria-current="step"]')?.focus()}>Scene navigator</button>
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
            <p className="vt-course-meta">{completedCount} / {rsaScenes.length} scenes reviewed</p>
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
        <div className={`vt-center-card ${fullscreen ? "vt-expanded" : ""}`}>
          {proofEnabled && <div className="vt-proof-controls vt-mode-switch" role="group" aria-label="Visualization mode">
            {([['spatial','Spatial 3D'],['mathematics','Mathematics'],['hybrid','Hybrid'],['isometric','Isometric diagram']] as const).map(([value,label])=><button type="button" key={value} className="vt-pb-chip" aria-pressed={mode===value} onClick={()=>{setRenderer(value);setFallbackMessage("");}}>{label}</button>)}
          </div>}
          {fallbackMessage && proofEnabled && <p className="vt-fallback-message" role="status">{fallbackMessage}</p>}
          {(!proofEnabled || mode === "isometric") ? <TeachingCanvas
            scene={scene}
            values={teachingValues}
            playing={isPlaying}
            completed={activeEvent?.state === "completed"}
            semanticEvent={activeSemanticEvent}
            selected={selected}
            onSelect={selectParticipant}
            speed={speed}
          /> : <div className={`vt-proof-stage ${mode === "hybrid" ? "vt-hybrid-stage" : ""}`}>
            {(mode === "spatial" || mode === "hybrid") && <SpatialProof event={activeSemanticEvent} playing={isPlaying} speed={speed} selected={selected} onSelect={selectParticipant} onUnavailable={fallback}/>}
            {(mode === "mathematics" || mode === "hybrid") && <MathematicsProof scene={scene.slug} draft={draft} event={activeSemanticEvent} events={semanticEvents} ready={loaded && !busy} error={computed.error} onChange={(field,value)=>{clearResult();setDraft(prior=>({...prior,[field]:value}));}}/>}
          </div>}
          {captions && <section className="vt-caption-area" aria-label="Scene caption" role="region"><strong>Caption</strong><p role="status" data-execution-state={activeEvent?.state} data-run-id={activeEvent?.runId}>{activeCaption}</p></section>}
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
                    title={s.title}
                    onKeyDown={event=>{if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault(); const next=event.key==="ArrowLeft"?idx-1:idx+1; goToScene(next); const buttons=event.currentTarget.parentElement?.querySelectorAll("button"); (buttons?.[Math.max(0,Math.min(rsaScenes.length-1,next))] as HTMLButtonElement | undefined)?.focus();}}}
                    onClick={() => goToScene(idx)}
                  >
                    <span className="vt-sr-only">Scene {s.number}: </span>
                    <span className="vt-tstep-circle" aria-hidden="true">
                      {isDone ? "✓" : s.number}
                    </span>
                    <span>{s.shortTitle}</span>{isDone && <span className="vt-sr-only"> reviewed</span>}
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
              <button type="button" className="vt-pb-chip" disabled={busy || !loaded || scene.kind === "quiz"} onClick={togglePlayback}>{isPlaying ? "Pause" : "Play"}</button>
              <button type="button" className="vt-pb-chip" disabled={busy || !loaded || scene.kind === "quiz"} onClick={stepPlayback}>Step</button>
              {proofEnabled && <><button type="button" className="vt-pb-chip" disabled={cursor<=0 || busy} onClick={()=>{setPlaying(false);setCursor(value=>value-1);}}>Back step</button><button type="button" className="vt-pb-chip" onClick={clearResult}>Reset</button></>}
            </div>

            <div className="vt-pb-group">
              <button
                type="button"
                className="vt-pb-chip"
                aria-label="CC captions"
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
              <button type="button" className="vt-pb-chip" disabled={busy || !loaded || scene.kind === "quiz"} onClick={()=>void runSceneOperation(false,true)}>Replay</button>
              <button ref={expandButton} type="button" className="vt-pb-chip" onClick={()=>setFullscreen(value=>!value)}>{fullscreen ? "Exit expanded view" : "Expand"}</button>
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
        <div className="vt-tabs" role="group" aria-label="Lesson companion view">
          {(["explain", "inspect"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="vt-tab"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
            >
              {t === "explain" ? "Explain" : "Inspect"}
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
                            className={`vt-quiz-option ${answers[qi] === oi ? "selected" : ""}`}
                            aria-pressed={answers[qi] === oi}
                            onClick={() => {
                              clearResult();
                              setAnswers(prev => prev.map((value, idx) => idx === qi ? oi : value));
                            }}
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
                  disabled={busy || !loaded || !!(pendingReview && pendingReview !== scene.slug)}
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
                    {syncError} {pendingReview && !busy && (
                      <button type="button" onClick={() => void markLessonReviewed(pendingReview)}>Retry progress sync</button>
                    )}
                  </p>
                )}
                {!captions && activeEvent?.state === "completed" && (
                  <div className="vt-formula-box" role="status" data-execution-state={activeEvent.state} data-run-id={activeEvent.runId}>
                    {activeEvent.value}
                  </div>
                )}
                {opError && (
                  <p role="alert" className="vt-error">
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

        </div>
      </aside>
    </div>
  );
}
