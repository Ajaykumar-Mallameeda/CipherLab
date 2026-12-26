"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  connect,
  route,
  type Edge,
  type Node,
  type Topology,
} from "../../../packages/simulation-core";
import {
  modPow,
  rsaExperiment,
  primeChoices,
} from "../../../packages/crypto-education";
import styles from "./studio.module.css";
import { useIdentity, useRsaDraft } from "../components/identity-context";
import { restoreExperiment, saveExperiment } from "@/lib/notebook";
import {
  topologyChallengeKey,
  topologyChallenges,
} from "@/lib/topology-challenges";
import {
  verifyCertificate,
  type Scenario,
} from "../../../packages/crypto-education/scenarios";

const types = ["Alice", "Bob", "Eve", "Relay", "CA"] as const;
const canvas = { width: 720, height: 420 };
function preset(kind: string): Topology {
  const nodes: Node[] = [
    { id: "alice", type: "Alice", x: 110, y: 160 },
    { id: "bob", type: "Bob", x: 610, y: 160 },
  ];
  const edges: Edge[] = [];
  if (["relay", "observe", "keys", "exchange", "certificate"].includes(kind)) {
    nodes.push({ id: "relay", type: "Relay", x: 360, y: 160 });
    edges.push(
      { id: "first", from: "alice", to: "relay", kind: "two" },
      { id: "second", from: "relay", to: "bob", kind: "two" },
    );
  } else edges.push({ id: "direct", from: "alice", to: "bob", kind: "two" });
  if (kind === "observe") {
    nodes.push({ id: "eve", type: "Eve", x: 360, y: 310 });
    edges.push({
      id: "observation",
      from: "relay",
      to: "eve",
      kind: "observe",
    });
  }
  if (kind === "certificate") {
    nodes.push({ id: "ca", type: "CA", x: 610, y: 65 });
    edges.push({ id: "certificate", from: "ca", to: "bob", kind: "trust" });
  }
  return { schemaVersion: 1, nodes, edges };
}

export function Sandbox() {
  const identity = useIdentity();
  const [topology, setTopology] = useState(() => preset("direct"));
  const [presetChoice, setPresetChoice] = useState("exchange");
  const [primeBits, setPrimeBits] = useState(4);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("preset");
    if (value && ["direct", "relay", "observe"].includes(value))
      queueMicrotask(() => setTopology(preset(value)));
  }, []);
  const [selected, setSelected] = useState("alice");
  const [sender, setSender] = useState("alice");
  const [receiver, setReceiver] = useState("bob");
  const [target, setTarget] = useState("bob");
  const [kind, setKind] = useState<Edge["kind"]>("two");
  const [mode, setMode] = useState("encrypted");
  const [draft, setDraft] = useRsaDraft("sandbox", {
    p: "61",
    q: "53",
    e: "17",
    m: "65",
  });
  const [origin, setOrigin] = useState<{
    draft: typeof draft;
    lesson: string;
  }>();
  const pathname = usePathname();
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const lesson = query.get("lesson");
    const fromStudio = query.get("source") === "studio";
    const values = Object.fromEntries(
      ["p", "q", "e", "m"].map((key) => [key, query.get(key)]),
    );
    if (
      (fromStudio || (lesson && /^[a-z]+$/.test(lesson))) &&
      Object.values(values).every((value) => value && /^\d{1,9}$/.test(value))
    ) {
      const initial = values as typeof draft;
      queueMicrotask(() => {
        if (lesson && !fromStudio) setOrigin({ draft: initial, lesson });
        setDraft(initial);
        setTopology(preset(fromStudio ? "direct" : "relay"));
      });
    }
  }, [setDraft]);
  const [tamper, setTamper] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [challenge, setChallenge] = useState("");
  const [challengeStatus, setChallengeStatus] = useState("");
  const challengeKey =
    identity && challenge ? topologyChallengeKey(identity.id, challenge) : null;
  useEffect(() => {
    if (!challengeKey || challengeStatus !== "Objective completed.") return;
    try {
      localStorage.setItem(challengeKey, "completed");
    } catch {
      queueMicrotask(() =>
        setNotice(
          "Topology challenge progress could not be saved on this browser.",
        ),
      );
    }
  }, [challengeKey, challengeStatus]);
  const [plainObserved, setPlainObserved] = useState<{
    message: string;
    payload: string;
  }>();
  const [prompt, setPrompt] = useState<{ plain: string; cipher: string }>();
  const [trustCase, setTrustCase] = useState<Scenario>("normal");
  const [certificateStatus, setCertificateStatus] = useState("");
  const [requireTrust, setRequireTrust] = useState(false);
  const [trustedFingerprint, setTrustedFingerprint] = useState("");
  const certificateLink = topology.edges.find(
    (edge) => edge.kind === "trust" && edge.to === receiver,
  );
  const certificateFingerprint = certificateLink
    ? JSON.stringify([
        certificateLink.id,
        receiver,
        draft.p,
        draft.q,
        draft.e,
        trustCase,
      ])
    : "";
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("challenge");
    if (!id || !topologyChallenges.some(([challengeId]) => challengeId === id))
      return;
    queueMicrotask(() => {
      setChallenge(id);
      if (id === "route") {
        const graph = preset("relay");
        setTopology({ ...graph, edges: graph.edges.slice(0, 1) });
        setMode("plaintext");
      } else if (id === "compare") setTopology(preset("observe"));
      else if (id === "certificate") {
        const graph = preset("direct");
        setTopology({
          ...graph,
          nodes: [...graph.nodes, { id: "ca", type: "CA", x: 360, y: 60 }],
        });
      }
    });
  }, []);
  useEffect(() => {
    restoreExperiment("sandbox")
      .then((record) => {
        if (record?.topology) {
          setTopology(record.topology);
          setDraft(record.draft);
          setSender(record.sender ?? "");
          setReceiver(record.receiver ?? "");
          setMode(record.mode ?? "encrypted");
          setTamper(record.tamper ?? false);
          setRequireTrust(record.requireTrust ?? false);
          setTrustCase(record.trustCase ?? "normal");
        }
      })
      .catch((cause) => setError(cause.message));
  }, [setDraft]);
  const [execution, setExecution] = useState<{
    path: string[];
    payload: string;
    recovered: string;
    events: string[];
    positions: (string | null)[];
  }>();
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const drag = useRef<
    | { id: string; x: number; y: number; startX: number; startY: number }
    | undefined
  >(undefined);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!playing || !execution) return;
    const timer = window.setTimeout(() => {
      const next = step + 1;
      setStep(next);
      if (next >= execution.events.length - 1) setPlaying(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [playing, execution, step]);
  function invalidate() {
    setPlaying(false);
    setExecution(undefined);
    setStep(-1);
    setError("");
  }
  function update(value: Topology) {
    invalidate();
    setTopology(value);
  }
  function addNode(type: Node["type"], position?: { x: number; y: number }) {
    if (topology.nodes.length >= 14) return;
    const id = crypto.randomUUID();
    const column = topology.nodes.length % 4;
    const row = Math.floor(topology.nodes.length / 4);
    update({
      ...topology,
      nodes: [
        ...topology.nodes,
        {
          id,
          type,
          x: position
            ? Math.max(45, Math.min(675, position.x))
            : 100 + column * 160,
          y: position ? Math.max(24, Math.min(396, position.y)) : 65 + row * 90,
        },
      ],
    });
    setSelected(id);
  }
  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }
  function fitView() {
    if (!topology.nodes.length) return resetView();
    const xs = topology.nodes.map((node) => node.x);
    const ys = topology.nodes.map((node) => node.y);
    const [left, right, top, bottom] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
    ];
    const scale = Math.min(
      2,
      canvas.width / (right - left + 140),
      canvas.height / (bottom - top + 100),
    );
    setZoom(scale);
    setPan({
      x: (canvas.width - (left + right) * scale) / 2,
      y: (canvas.height - (top + bottom) * scale) / 2,
    });
  }
  function moveNode(id: string, dx: number, dy: number) {
    setTopology((old) => ({
      ...old,
      nodes: old.nodes.map((node) =>
        node.id === id
          ? {
              ...node,
              x: Math.max(40, Math.min(680, node.x + dx)),
              y: Math.max(30, Math.min(390, node.y + dy)),
            }
          : node,
      ),
    }));
  }
  function load(kind: string) {
    update(preset(kind));
    setSelected("alice");
    setSender("alice");
    setReceiver("bob");
    setTarget("bob");
    resetView();
  }
  function run(play = true) {
    invalidate();
    try {
      if (
        requireTrust &&
        mode === "encrypted" &&
        (!certificateFingerprint ||
          trustedFingerprint !== certificateFingerprint)
      )
        throw new Error(
          "Verify a trusted certificate for the recipient before sending encrypted data.",
        );
      const path = route(topology, sender, receiver);
      if (!/^\d{1,9}$/.test(draft.m))
        throw new Error("Enter a nonnegative whole-number message.");
      const result =
        mode === "encrypted"
          ? rsaExperiment(draft.p, draft.q, draft.e, draft.m)
          : undefined;
      const ciphertext = result
        ? result.ciphertext
        : BigInt(draft.m).toString();
      const payload =
        result && tamper
          ? ((BigInt(ciphertext) + 1n) % result.n).toString()
          : ciphertext;
      const recovered = result
        ? modPow(payload, result.d.toString(), result.n.toString())
        : payload;
      const events = [
        `Route validated: ${path.map((id) => topology.nodes.find((node) => node.id === id)?.type).join(" → ")}`,
      ];
      const positions: (string | null)[] = [null];
      const event = (message: string, position: string | null) => {
        events.push(message);
        positions.push(position);
      };
      if (result) {
        for (const id of route(topology, receiver, sender))
          event(
            `Public key (${result.e}, ${result.n}) at ${topology.nodes.find((node) => node.id === id)?.type}`,
            id,
          );
        event(`Encrypted message: ${ciphertext}`, sender);
      }
      if (tamper && result)
        event(`Ciphertext changed: ${ciphertext} → ${payload}`, sender);
      for (const id of path) {
        event(
          `${topology.nodes.find((node) => node.id === id)?.type} ${id === receiver ? "receives" : "forwards"} ${payload}`,
          id,
        );
        for (const edge of topology.edges.filter(
          (edge) => edge.from === id && edge.kind === "observe",
        ))
          event(
            `${topology.nodes.find((node) => node.id === edge.to)?.type} observes ${payload}`,
            edge.to,
          );
      }
      event(`Recovered message: ${recovered}`, receiver);
      setExecution({ path, payload, recovered, events, positions });
      setStep(0);
      setPlaying(play);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  function point(event: { clientX: number; clientY: number }) {
    const matrix = svg.current?.getScreenCTM();
    const position = new DOMPoint(event.clientX, event.clientY);
    const svgPoint = matrix
      ? position.matrixTransform(matrix.inverse())
      : position;
    return { x: svgPoint.x / zoom, y: svgPoint.y / zoom };
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const p = point(event),
      d = drag.current;
    if (d.id === "pan") {
      setPan({
        x: d.startX + (p.x - d.x) * zoom,
        y: d.startY + (p.y - d.y) * zoom,
      });
      return;
    }
    setTopology((old) => ({
      ...old,
      nodes: old.nodes.map((node) =>
        node.id === d.id
          ? {
              ...node,
              x: Math.max(40, Math.min(680, d.startX + p.x - d.x)),
              y: Math.max(30, Math.min(390, d.startY + p.y - d.y)),
            }
          : node,
      ),
    }));
  }
  const participants = topology.nodes.filter(
    (node) => node.type === "Alice" || node.type === "Bob",
  );
  const done = execution && step >= execution.events.length - 1;
  const packet = topology.nodes.find(
    (node) => node.id === execution?.positions[step],
  );
  const save = () =>
    saveExperiment({
      type: "sandbox",
      draft,
      topology,
      sender,
      receiver,
      mode: mode as "encrypted" | "plaintext",
      tamper,
      requireTrust,
      trustCase: trustCase as "normal" | "expired" | "untrusted" | "edited",
    })
      .then(() => setNotice("Saved to your local notebook."))
      .catch((cause) => setNotice(cause.message));
  useEffect(() => {
    if (!done || !execution || !challenge) return;
    queueMicrotask(() => {
      if (
        challenge === "route" &&
        mode === "plaintext" &&
        execution.recovered === BigInt(draft.m).toString()
      )
        setChallengeStatus("Objective completed.");
      if (
        challenge === "protect" &&
        mode === "encrypted" &&
        execution.recovered === BigInt(draft.m).toString()
      )
        setChallengeStatus("Objective completed.");
      if (
        challenge === "compare" &&
        execution.events.some((event) => event.includes("observes"))
      ) {
        if (
          mode === "plaintext" &&
          (plainObserved?.message !== draft.m ||
            plainObserved.payload !== execution.payload)
        )
          setPlainObserved({ message: draft.m, payload: execution.payload });
        else if (
          mode === "encrypted" &&
          plainObserved?.message === draft.m &&
          plainObserved.payload !== execution.payload
        )
          setPrompt({
            plain: plainObserved.payload,
            cipher: execution.payload,
          });
      }
    });
  }, [done, execution, challenge, mode, draft.m, plainObserved]);
  return (
    <section className={`stack ${styles.studio}`}>
      {challenge && (
        <section className="panel stack">
          <h2>
            {
              {
                route: "Establish a route",
                protect: "Protect a message",
                compare: "Compare visible payloads",
                certificate: "Establish certificate trust",
              }[challenge]
            }
          </h2>
          <p>
            {
              {
                route:
                  "Deliver a plaintext message to Bob by completing the Relay link.",
                protect: "Encrypt for Bob and verify the recovered value.",
                compare:
                  "Observe plaintext and ciphertext at Eve with the same input.",
                certificate: "Connect a CA to Bob and verify its certificate.",
              }[challenge]
            }
          </p>
          <p role="status">{challengeStatus}</p>
          {prompt && (
            <div className="row">
              Which payload did Eve see during the encrypted run?
              {[prompt.plain, prompt.cipher].map((value) => (
                <button
                  key={value}
                  onClick={() =>
                    setChallengeStatus(
                      value === prompt.cipher
                        ? "Objective completed."
                        : "Try again.",
                    )
                  }
                >
                  {value}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      <header className={styles.heading}>
        <div>
          <h1>Experiment Sandbox</h1>
          <p>
            Build a virtual route, send a message, and inspect what each node
            receives.
          </p>
        </div>
        <div className="row">
          <button disabled={!done} onClick={save}>
            Save experiment
          </button>
          {origin && (
            <>
              <button
                onClick={() => {
                  load("relay");
                  setDraft(origin.draft);
                }}
              >
                Restart from Lesson
              </button>
              <Link
                className="button"
                href={
                  pathname.replace(/sandbox$/, "learn/rsa/") +
                  origin.lesson +
                  "?" +
                  new URLSearchParams(origin.draft)
                }
              >
                Return to Lesson
              </Link>
            </>
          )}
        </div>
        {notice && (
          <span className={styles.notice} role="status">
            {notice}
          </span>
        )}
      </header>
      <div className={styles.sandboxLayout}>
        <section className={"panel stack " + styles.nodePalette}>
          <h2>Add a node</h2>
          <div className={styles.nodeList}>
            {types.map((type) => (
              <button
                key={type}
                aria-label={"Add " + type}
                disabled={topology.nodes.length >= 14}
                draggable={topology.nodes.length < 14}
                onDragStart={(event) => {
                  event.dataTransfer.setData(
                    "application/x-cipherlab-node",
                    type,
                  );
                  event.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => addNode(type)}
              >
                {type === "CA" ? "Certificate Authority" : type}{" "}
                <span aria-hidden="true">+</span>
              </button>
            ))}
          </div>
          <p>Drag onto the canvas or select a node type to add it.</p>
          <details open className={styles.palettePresets}>
            <summary>Presets</summary>
            <label>
              Topology preset
              <select
                value={presetChoice}
                onChange={(event) => setPresetChoice(event.target.value)}
              >
                <option value="keys">RSA key generation</option>
                <option value="exchange">Message exchange</option>
                <option value="observe">Plaintext vs. ciphertext</option>
                <option value="certificate">Certificate trust</option>
              </select>
            </label>
            <button
              onClick={() => {
                load(presetChoice);
                setDraft({ p: "5", q: "11", e: "3", m: "7" });
                setMode(presetChoice === "observe" ? "plaintext" : "encrypted");
                setTamper(false);
              }}
            >
              Load preset
            </button>
            <details>
              <summary>Quick layouts</summary>
              <div className="row">
                <button onClick={() => load("direct")}>Direct</button>
                <button onClick={() => load("relay")}>Relay</button>
                <button onClick={() => load("observe")}>Observer</button>
              </div>
            </details>
            <button
              onClick={() => {
                update({ schemaVersion: 1, nodes: [], edges: [] });
                setSelected("");
                setSender("");
                setReceiver("");
              }}
            >
              Clear topology
            </button>
          </details>
        </section>
        <div className="stack">
          <section className={"panel " + styles.canvasPanel}>
            <header className={styles.canvasBar}>
              <strong>Topology</strong>
              <div className="row">
                <button
                  aria-label="Zoom out"
                  onClick={() => setZoom((old) => Math.max(0.5, old - 0.2))}
                >
                  −
                </button>
                <code>{Math.round(zoom * 100)}%</code>
                <button
                  aria-label="Zoom in"
                  onClick={() => setZoom((old) => Math.min(2, old + 0.2))}
                >
                  +
                </button>
                <button onClick={fitView}>Fit view</button>
                <button onClick={resetView}>Reset view</button>
              </div>
            </header>
            <svg
              ref={svg}
              viewBox={`0 0 ${canvas.width} ${canvas.height}`}
              className="instrument sandbox-graph"
              style={{
                width: "100%",
                touchAction: "none",
                background: "#141812",
              }}
              aria-label="Interactive topology canvas"
              aria-description="Use the arrow keys to pan, or focus a node to move it."
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                const offsets: Record<string, readonly [number, number]> = {
                  ArrowLeft: [-20, 0],
                  ArrowRight: [20, 0],
                  ArrowUp: [0, -20],
                  ArrowDown: [0, 20],
                };
                const offset = offsets[event.key];
                if (!offset) return;
                event.preventDefault();
                setPan(({ x, y }) => ({ x: x + offset[0], y: y + offset[1] }));
              }}
              onDragOver={(event) => {
                if (
                  event.dataTransfer.types.includes(
                    "application/x-cipherlab-node",
                  )
                )
                  event.preventDefault();
              }}
              onDrop={(event) => {
                const type = types.find(
                  (candidate) =>
                    candidate ===
                    event.dataTransfer.getData("application/x-cipherlab-node"),
                );
                if (!type) return;
                event.preventDefault();
                const p = point(event);
                addNode(type, { x: p.x - pan.x / zoom, y: p.y - pan.y / zoom });
              }}
              onPointerDown={(event) => {
                if (event.target !== event.currentTarget) return;
                const p = point(event);
                drag.current = {
                  id: "pan",
                  ...p,
                  startX: pan.x,
                  startY: pan.y,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={move}
              onPointerUp={() => {
                drag.current = undefined;
              }}
              onPointerCancel={() => {
                drag.current = undefined;
              }}
              onLostPointerCapture={() => {
                drag.current = undefined;
              }}
            >
              <defs>
                <pattern
                  id="sandbox-grid"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="1" fill="#3b4636" />
                </pattern>
              </defs>
              <rect
                width={canvas.width}
                height={canvas.height}
                fill="url(#sandbox-grid)"
                pointerEvents="none"
              />
              <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
                <defs>
                  {["data", "observation"].map((kind) => (
                    <marker
                      key={kind}
                      id={`sandbox-arrow-${kind}`}
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path
                        d="M0 0 L10 5 L0 10"
                        fill={kind === "observation" ? "#f1cf91" : "#a2d98a"}
                      />
                    </marker>
                  ))}
                </defs>
                {topology.edges.map((edge) => {
                  const a = topology.nodes.find(
                      (node) => node.id === edge.from,
                    ),
                    b = topology.nodes.find((node) => node.id === edge.to);
                  if (!a || !b) return null;
                  const dx = b.x - a.x,
                    dy = b.y - a.y;
                  const boundary = Math.max(
                    Math.abs(dx) / 49,
                    Math.abs(dy) / 28,
                    2,
                  );
                  const marker = `url(#sandbox-arrow-${edge.kind === "observe" ? "observation" : "data"})`;
                  return (
                    <line
                      key={edge.id}
                      x1={a.x + dx / boundary}
                      y1={a.y + dy / boundary}
                      x2={b.x - dx / boundary}
                      y2={b.y - dy / boundary}
                      markerEnd={marker}
                      markerStart={edge.kind === "two" ? marker : undefined}
                      stroke={edge.kind === "observe" ? "#f1cf91" : "#a2d98a"}
                      strokeWidth="2"
                      strokeDasharray={
                        edge.kind === "observe" || edge.kind === "trust"
                          ? "6 4"
                          : undefined
                      }
                    />
                  );
                })}
                {topology.nodes.map((node) => (
                  <g
                    key={node.id}
                    transform={`translate(${node.x} ${node.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${node.type} ${node.id}`}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected(node.id);
                      }
                      const directions: Record<string, [number, number]> = {
                        ArrowLeft: [-10, 0],
                        ArrowRight: [10, 0],
                        ArrowUp: [0, -10],
                        ArrowDown: [0, 10],
                      };
                      const direction = directions[event.key];
                      if (direction) {
                        event.preventDefault();
                        setSelected(node.id);
                        moveNode(node.id, ...direction);
                      }
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      setSelected(node.id);
                      const p = point(event);
                      drag.current = {
                        id: node.id,
                        ...p,
                        startX: node.x,
                        startY: node.y,
                      };
                      svg.current?.setPointerCapture(event.pointerId);
                    }}
                  >
                    <rect
                      x="-45"
                      y="-24"
                      width="90"
                      height="48"
                      rx="8"
                      fill={selected === node.id ? "#36532b" : "#263128"}
                      stroke={selected === node.id ? "#9fe870" : "#687b67"}
                    />
                    <text
                      textAnchor="middle"
                      y="5"
                      fill="#eff8eb"
                      fontSize="14"
                    >
                      {node.type}
                    </text>
                  </g>
                ))}
                {packet && (
                  <circle
                    className="simulation-packet"
                    cx={packet.x}
                    cy={packet.y - 35}
                    r="6"
                    fill="#9fe870"
                  />
                )}
              </g>
            </svg>
            <div className={styles.canvasStatus}>
              <span>
                {playing
                  ? "Running"
                  : done
                    ? "Run complete"
                    : execution
                      ? "Paused"
                      : "Configured"}
              </span>
              <span>Drag the background to pan</span>
            </div>
            <div className={"row " + styles.sandboxTransport}>
              <button className="primary" onClick={() => run()}>
                Run experiment
              </button>
              <button
                data-teach-step="next"
                disabled={!!done}
                onClick={() => {
                  setPlaying(false);
                  if (execution)
                    setStep((value) =>
                      Math.min(value + 1, execution.events.length - 1),
                    );
                  else run(false);
                }}
              >
                Step operation
              </button>
              <button disabled={!playing} onClick={() => setPlaying(false)}>
                Pause
              </button>
              <button
                disabled={!execution || playing || !!done}
                onClick={() => setPlaying(true)}
              >
                Resume
              </button>
              <button
                disabled={!execution}
                onClick={() => {
                  setStep(0);
                  setPlaying(true);
                }}
              >
                Replay
              </button>
              <button
                disabled={!execution}
                onClick={() => {
                  invalidate();
                  setNotice("Run cancelled.");
                }}
              >
                Cancel
              </button>
              <button onClick={invalidate}>Reset run</button>
            </div>
            {error && <p role="alert">{error}</p>}
          </section>
          <div className={styles.sandboxResultsGrid}>
            <section className="panel stack">
              <h2>Experiment result</h2>
              {done ? (
                <p role="status">
                  Recovered message: <code>{execution.recovered}</code>
                </p>
              ) : (
                <p>Run an experiment to see its computed results.</p>
              )}
            </section>
            <section className="panel stack">
              <h2>Execution trace</h2>
              <label>
                Filter trace
                <input
                  type="search"
                  value={eventFilter}
                  onChange={(event) => setEventFilter(event.target.value)}
                />
              </label>
              {execution ? (
                <ol>
                  {execution.events
                    .slice(0, step + 1)
                    .map((event, i) =>
                      event
                        .toLowerCase()
                        .includes(eventFilter.trim().toLowerCase()) ? (
                        <li key={i}>{event}</li>
                      ) : null,
                    )}
                </ol>
              ) : (
                <p>Events appear here during the simulation.</p>
              )}
            </section>
          </div>
        </div>
        <aside className={"stack " + styles.sandboxInspector}>
          <section className="panel stack">
            <h2>Communication</h2>
            <div className={styles.fields}>
              <label>
                Sender
                <select
                  value={sender}
                  onChange={(e) => {
                    invalidate();
                    setSender(e.target.value);
                  }}
                >
                  <option value="">Choose sender</option>
                  {participants.map((node) => (
                    <option value={node.id} key={node.id}>
                      {node.type} ({node.id.slice(0, 5)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Recipient
                <select
                  value={receiver}
                  onChange={(e) => {
                    invalidate();
                    setReceiver(e.target.value);
                  }}
                >
                  <option value="">Choose recipient</option>
                  {participants.map((node) => (
                    <option value={node.id} key={node.id}>
                      {node.type} ({node.id.slice(0, 5)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Mode
                <select
                  value={mode}
                  onChange={(e) => {
                    invalidate();
                    setMode(e.target.value);
                  }}
                >
                  <option value="encrypted">Encrypted</option>
                  <option value="plaintext">Plaintext</option>
                </select>
              </label>
              <label>
                Message
                <input
                  aria-label="Message m"
                  value={draft.m}
                  onChange={(event) => {
                    invalidate();
                    setDraft((old) => ({ ...old, m: event.target.value }));
                  }}
                />
              </label>
            </div>
            <details>
              <summary>Educational RSA keys</summary>
              <div className="row" style={{ flexWrap: "wrap" }}>
                <label>
                  Prime bit length
                  <select
                    value={primeBits}
                    onChange={(event) =>
                      setPrimeBits(Number(event.target.value))
                    }
                  >
                    {[3, 4, 5, 6, 7, 8].map((bits) => (
                      <option key={bits}>{bits}</option>
                    ))}
                  </select>
                </label>
                <button
                  onClick={() => {
                    const choices = primeChoices(primeBits);
                    const index = Math.floor(Math.random() * choices.length);
                    invalidate();
                    setDraft((previous) => ({
                      ...previous,
                      p: String(choices[index]),
                      q: String(choices[(index + 1) % choices.length]),
                    }));
                  }}
                >
                  New primes
                </button>
                <button
                  onClick={() => {
                    invalidate();
                    try {
                      if (
                        !topology.nodes.some(
                          (node) =>
                            node.id === receiver &&
                            ["Alice", "Bob"].includes(node.type),
                        )
                      )
                        throw new Error("Choose a recipient first.");
                      const key = rsaExperiment(draft.p, draft.q, draft.e, "0");
                      setNotice(
                        `Recipient public key (${key.e}, ${key.n}); private exponent ${key.d} (instructor inspection).`,
                      );
                    } catch (cause) {
                      setError((cause as Error).message);
                    }
                  }}
                >
                  Generate recipient keys
                </button>
              </div>
              <div className={styles.fields}>
                {Object.entries(draft)
                  .filter(([key]) => key !== "m")
                  .map(([key, value]) => (
                    <label key={key}>
                      {key}
                      <input
                        value={value}
                        onChange={(e) => {
                          invalidate();
                          setDraft((old) => ({
                            ...old,
                            [key]: e.target.value,
                          }));
                        }}
                      />
                    </label>
                  ))}
              </div>
            </details>
            <details>
              <summary>Certificate trust</summary>
              <label>
                <input
                  type="checkbox"
                  checked={requireTrust}
                  onChange={(event) => {
                    invalidate();
                    setRequireTrust(event.target.checked);
                  }}
                />{" "}
                Require trusted recipient certificate
              </label>
              <label>
                Certificate trust
                <select
                  value={trustCase}
                  onChange={(e) => {
                    setTrustCase(e.target.value as Scenario);
                    setCertificateStatus("");
                  }}
                >
                  <option value="normal">Trusted</option>
                  <option value="expired">Expired</option>
                  <option value="untrusted">Untrusted issuer</option>
                  <option value="edited">Edited record</option>
                </select>
              </label>
              <button
                onClick={async () => {
                  try {
                    if (
                      !topology.edges.some(
                        (edge) => edge.kind === "trust" && edge.to === receiver,
                      )
                    )
                      throw new Error(
                        "Connect a Certificate Authority to the recipient.",
                      );
                    const values = rsaExperiment(
                      draft.p,
                      draft.q,
                      draft.e,
                      "0",
                    );
                    const result = await verifyCertificate(
                      trustCase,
                      `(${values.e}, ${values.n})`,
                    );
                    setTrustedFingerprint(
                      result.trusted ? certificateFingerprint : "",
                    );
                    setCertificateStatus(
                      result.trusted
                        ? "Certificate trusted"
                        : "Certificate rejected",
                    );
                    if (result.trusted && challenge === "certificate")
                      setChallengeStatus("Objective completed.");
                  } catch (cause) {
                    setTrustedFingerprint("");
                    setCertificateStatus((cause as Error).message);
                  }
                }}
              >
                Verify certificate
              </button>
              <p role="status">
                {certificateStatus === "Certificate trusted" &&
                trustedFingerprint !== certificateFingerprint
                  ? "Verify the current recipient configuration."
                  : certificateStatus}
              </p>
            </details>
            <label>
              <input
                type="checkbox"
                checked={tamper}
                onChange={(e) => {
                  invalidate();
                  setTamper(e.target.checked);
                }}
              />{" "}
              Modify ciphertext
            </label>
          </section>
          <section className="panel stack">
            <h2>Connections</h2>
            <label>
              Connect to
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">Choose endpoint</option>
                {topology.nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.type} ({node.id.slice(0, 5)})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Link type
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as Edge["kind"])}
              >
                <option value="two">Two-way</option>
                <option value="one">One-way</option>
                <option value="observe">Observation</option>
                <option value="trust">Certificate</option>
              </select>
            </label>
            <button
              onClick={() => {
                try {
                  update(
                    connect(topology, {
                      id: crypto.randomUUID(),
                      from: selected,
                      to: target,
                      kind,
                    }),
                  );
                } catch (cause) {
                  setError((cause as Error).message);
                }
              }}
            >
              Connect
            </button>
            <details>
              <summary>Inspect connections</summary>
              <div className="stack">
                {topology.edges.map((edge) => (
                  <button
                    key={edge.id}
                    onClick={() =>
                      update({
                        ...topology,
                        edges: topology.edges.filter(
                          (link) => link.id !== edge.id,
                        ),
                      })
                    }
                  >
                    Remove{" "}
                    {topology.nodes.find((node) => node.id === edge.from)?.type}{" "}
                    → {topology.nodes.find((node) => node.id === edge.to)?.type}{" "}
                    ({edge.kind})
                  </button>
                ))}
              </div>
            </details>
          </section>
          <section className="panel stack">
            <h2>Inspector</h2>
            <dl
              style={{
                display: "grid",
                gap: "4px",
                margin: 0,
                fontSize: "13px",
              }}
            >
              <div className="row" style={{ justifyContent: "space-between" }}>
                <dt>Mode</dt>
                <dd style={{ margin: 0, fontFamily: "var(--mono)" }}>
                  {mode === "encrypted" ? "RSA encrypted" : "Plaintext"}
                </dd>
              </div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <dt>Sender</dt>
                <dd style={{ margin: 0, fontFamily: "var(--mono)" }}>
                  {topology.nodes.find((node) => node.id === sender)?.type ??
                    "—"}
                </dd>
              </div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <dt>Recipient</dt>
                <dd style={{ margin: 0, fontFamily: "var(--mono)" }}>
                  {topology.nodes.find((node) => node.id === receiver)?.type ??
                    "—"}
                </dd>
              </div>
            </dl>
            <label>
              Selected node
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">Select node</option>
                {topology.nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.type} ({node.id.slice(0, 5)})
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!selected}
              onClick={() => {
                update({
                  ...topology,
                  nodes: topology.nodes.filter((node) => node.id !== selected),
                  edges: topology.edges.filter(
                    (edge) => edge.from !== selected && edge.to !== selected,
                  ),
                });
                if (sender === selected) setSender("");
                if (receiver === selected) setReceiver("");
                setSelected("");
              }}
            >
              Remove node
            </button>
            <details>
              <summary>Keyboard movement</summary>
              <p>
                Use arrow keys on a focused node, or the movement controls
                below.
              </p>
              <div className="row" style={{ flexWrap: "wrap" }}>
                {(
                  [
                    ["Left", -10, 0],
                    ["Right", 10, 0],
                    ["Up", 0, -10],
                    ["Down", 0, 10],
                  ] as const
                ).map(([label, dx, dy]) => (
                  <button
                    key={label}
                    disabled={
                      !topology.nodes.some((node) => node.id === selected)
                    }
                    onClick={() => moveNode(selected, dx, dy)}
                  >
                    Move {label.toLowerCase()}
                  </button>
                ))}
              </div>
            </details>
          </section>
        </aside>
      </div>
    </section>
  );
}
