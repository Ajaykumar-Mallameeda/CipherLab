"use client";

import React, { useRef, useState } from "react";
import { ParticipantIllustration, type ParticipantState } from "./participants";
import type { SceneMeta } from "./scene-registry";

export interface TeachingValues {
  p?: string;
  q?: string;
  n?: string;
  phi?: string;
  e?: string;
  d?: string;
  publicKey?: string;
  privateKey?: string;
  message?: string;
  ciphertext?: string;
  recovered?: string;
  caIssuer?: string;
  trustVerdict?: "trusted" | "rejected";
}

/** Crisp extruded isometric 3D pedestal base rendered in pure vector SVG */
function IsometricPlatform({
  x,
  y,
  w = 156,
  h = 62,
  depth = 18,
  accent = "#9fe870",
  tint = "#1b2e16",
  sideLeft = "#12210e",
  sideRight = "#0c1609",
  glow = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  depth?: number;
  accent?: string;
  tint?: string;
  sideLeft?: string;
  sideRight?: string;
  glow?: boolean;
}) {
  const hw = w / 2;
  const hh = h / 2;
  return (
    <g aria-hidden="true">
      {/* Ground contact shadow */}
      <polygon
        points={`${x},${y + depth + hh + 12} ${x + hw + 10},${y + depth + 10} ${x},${y + depth - hh + 10} ${x - hw - 10},${y + depth + 10}`}
        fill="rgba(0,0,0,0.45)"
      />
      {/* Left extruded wall */}
      <polygon
        points={`${x - hw},${y} ${x},${y + hh} ${x},${y + hh + depth} ${x - hw},${y + depth}`}
        fill={sideLeft}
        stroke={accent}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Right extruded wall */}
      <polygon
        points={`${x + hw},${y} ${x},${y + hh} ${x},${y + hh + depth} ${x + hw},${y + depth}`}
        fill={sideRight}
        stroke={accent}
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      {/* Top diamond face */}
      <polygon
        points={`${x},${y - hh} ${x + hw},${y} ${x},${y + hh} ${x - hw},${y}`}
        fill={tint}
        stroke={accent}
        strokeWidth={glow ? 2.4 : 1.5}
      />
      {/* Inner etched ring */}
      <polygon
        points={`${x},${y - hh + 9} ${x + hw - 18},${y} ${x},${y + hh - 9} ${x - hw + 18},${y}`}
        fill="none"
        stroke={accent}
        strokeOpacity="0.3"
        strokeDasharray="4 4"
      />
    </g>
  );
}

const DEFAULT_ROT = { x: 14, y: -12 };

export function TeachingCanvas({
  scene,
  values,
  playing,
  completed,
  showCaptions,
  selected,
  onSelect,
  onTogglePlay,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  speed = 1,
}: {
  scene: SceneMeta;
  values: TeachingValues;
  playing: boolean;
  completed: boolean;
  showCaptions: boolean;
  selected?: string;
  onSelect: (name: string) => void;
  onTogglePlay: () => void;
  onResetView?: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  speed?: number;
}) {
  const [rot, setRot] = useState(DEFAULT_ROT);
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef<{
    x: number;
    y: number;
    rx: number;
    ry: number;
  } | null>(null);

  const flowDuration = `${(1.8 / speed).toFixed(2)}s`;
  const packetDuration = `${(2.5 / speed).toFixed(2)}s`;

  const isShare = scene.slug === "share";
  const isEncrypt = scene.slug === "encrypt";
  const isSend = scene.slug === "send";
  const isDecrypt = scene.slug === "decrypt";
  const isTrust = scene.kind === "trust";
  const isMath = scene.kind === "math";
  const showEve = scene.slug === "actors" || scene.slug === "send";

  const isTransformed =
    rot.x !== DEFAULT_ROT.x || rot.y !== DEFAULT_ROT.y || zoom !== 1;

  const aliceState: ParticipantState =
    isEncrypt || isSend
      ? playing || completed
        ? "encrypting"
        : "preparing"
      : isShare && completed
        ? "receiving"
        : isTrust && values.trustVerdict === "rejected"
          ? "error"
          : isTrust && values.trustVerdict === "trusted"
            ? "success"
            : selected === "Alice"
              ? "active"
              : "idle";

  const bobState: ParticipantState = isDecrypt
    ? completed
      ? "success"
      : "decrypting"
    : isShare
      ? completed || playing
        ? "sending"
        : "active"
      : isMath && completed
        ? "success"
        : selected === "Bob"
          ? "active"
          : "idle";

  const activeCaption =
    completed || playing ? scene.captionActive : scene.captionIdle;

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest(".vt-participant, button")) return;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      rx: rot.x,
      ry: rot.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRot({
      x: Math.max(-28, Math.min(34, dragRef.current.rx - dy * 0.14)),
      y: Math.max(-34, Math.min(34, dragRef.current.ry + dx * 0.16)),
    });
  }

  function handleReset() {
    setRot(DEFAULT_ROT);
    setZoom(1);
    onResetView?.();
  }

  // Contextual scene metrics (strictly revealing values already derived!)
  const metrics: Array<{ label: string; value: string }> = [];
  if (values.n && scene.number >= 4)
    metrics.push({ label: "MODULUS n", value: values.n });
  if (values.phi && scene.number >= 5)
    metrics.push({ label: "TOTIENT φ(n)", value: values.phi });
  if (values.publicKey && scene.number >= 8)
    metrics.push({ label: "PUBLIC KEY", value: values.publicKey });
  if (values.ciphertext && scene.number >= 10)
    metrics.push({ label: "CIPHERTEXT c", value: values.ciphertext });
  if (values.recovered && scene.number >= 12)
    metrics.push({ label: "RECOVERED m′", value: values.recovered });
  if (values.trustVerdict)
    metrics.push({
      label: "TRUST",
      value: values.trustVerdict === "trusted" ? "Trusted" : "Rejected",
    });

  return (
    <div
      className={`vt-canvas-shell ${isFullscreen ? "vt-canvas-fullscreen" : ""}`}
      data-playing={playing}
    >
      {/* Canvas top header bar */}
      <div className="vt-canvas-top">
        <div className="vt-canvas-heading">
          <div className="vt-canvas-kicker">
            <span className="vt-kicker-badge">{scene.category}</span>
            <span className="vt-kicker-step">
              Scene {scene.number} of 16 · 3D Isometric Stage
            </span>
          </div>
          <h3>{scene.objective}</h3>
        </div>
        <div className="vt-canvas-metrics">
          {metrics.slice(0, 3).map((m) => (
            <div className="vt-metric-chip" key={m.label}>
              <span>{m.label}</span>
              <strong
                className={
                  m.value === "Rejected"
                    ? "bad"
                    : m.value === "Trusted"
                      ? "ok"
                      : ""
                }
              >
                {m.value}
              </strong>
            </div>
          ))}
        </div>
      </div>

      {/* Main large 3D-oriented interactive SVG stage */}
      <div
        className="vt-canvas-stage vt-3d-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onDoubleClick={handleReset}
        onWheel={(e) => {
          e.preventDefault();
          setZoom((z) => Math.max(0.8, Math.min(1.45, z - e.deltaY * 0.001)));
        }}
      >
        <div
          className="vt-3d-plane"
          style={{
            transform: `perspective(1200px) rotateX(${rot.x.toFixed(1)}deg) rotateY(${rot.y.toFixed(1)}deg) scale(${zoom.toFixed(2)})`,
          }}
        >
          <svg
            viewBox="0 0 920 440"
            className="vt-canvas-svg"
            role="group"
            aria-label={`${scene.title} 3D isometric visualization`}
          >
            <defs>
              {/* Soft isometric floor diamonds */}
              <pattern
                id="vt-iso-grid"
                width="64"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M32 0 L64 16 L32 32 L0 16 Z"
                  fill="none"
                  stroke="#24331f"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="vt-stage-glow" cx="50%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#9fe870" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0e140c" stopOpacity="0" />
              </radialGradient>
              <marker
                id="vt-arrow-green"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path
                  d="M1 1.5L9 5L1 8.5"
                  fill="none"
                  stroke="#9fe870"
                  strokeWidth="2"
                />
              </marker>
              <marker
                id="vt-arrow-soft"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path
                  d="M1 1.5L9 5L1 8.5"
                  fill="none"
                  stroke="#c5edab"
                  strokeWidth="1.7"
                />
              </marker>
              <marker
                id="vt-arrow-eve"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto"
              >
                <path
                  d="M1 1.5L9 5L1 8.5"
                  fill="none"
                  stroke="#ffa7a9"
                  strokeWidth="1.7"
                />
              </marker>
            </defs>

            {/* Isometric floor plane */}
            <rect width="920" height="440" fill="url(#vt-iso-grid)" />
            <ellipse cx="460" cy="230" rx="420" ry="180" fill="url(#vt-stage-glow)" />

            {isMath ? (
              /* Extruded 3D Isometric Mathematical Key Derivation Blocks */
              <g>
                <path
                  d="M210 155 C265 110 295 110 350 155 M210 300 C265 255 295 255 350 300 M210 155 C270 210 290 245 350 300 M210 300 C270 245 290 210 350 155 M465 300 C510 265 530 265 565 300 M465 155 C560 95 660 95 735 155 M640 190 V255 M670 300 H735"
                  fill="none"
                  stroke="#9fe870"
                  strokeOpacity="0.72"
                  strokeWidth="2.4"
                  className={playing || completed ? "vt-dash-flow" : ""}
                  style={{
                    animationDuration: flowDuration,
                    animationPlayState: playing ? "running" : "paused",
                  }}
                  markerEnd="url(#vt-arrow-green)"
                />
                {[
                  { x: 135, y: 170, title: "Prime p", val: values.p ?? "—", active: scene.number >= 3 },
                  { x: 135, y: 315, title: "Prime q", val: values.q ?? "—", active: scene.number >= 3 },
                  { x: 390, y: 170, title: "Modulus n", val: values.n ?? "—", active: scene.number >= 4 },
                  { x: 390, y: 315, title: "Totient φ(n)", val: values.phi ?? "—", active: scene.number >= 5 },
                  { x: 615, y: 170, title: "Public e", val: values.e ?? "—", active: scene.number >= 6 },
                  { x: 615, y: 315, title: "Private d", val: values.d ?? "—", active: scene.number >= 7 },
                  { x: 795, y: 170, title: "Public Key", val: values.publicKey ?? "—", active: scene.number >= 8 },
                  { x: 795, y: 315, title: "Private Key", val: values.privateKey ?? "—", active: scene.number >= 8 },
                ].map((node) => (
                  <g
                    key={node.title}
                    className="vt-participant"
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.title}: ${node.val}`}
                    onClick={() => onSelect(node.title)}
                    style={{ cursor: "pointer" }}
                  >
                    <IsometricPlatform
                      x={node.x}
                      y={node.y + 18}
                      w={148}
                      h={54}
                      depth={16}
                      accent={
                        selected === node.title
                          ? "#cdffad"
                          : node.active
                            ? "#9fe870"
                            : "#3d4a3a"
                      }
                      tint={node.active ? "#1f3418" : "#151b13"}
                      glow={selected === node.title || node.active}
                    />
                    <g transform={`translate(${node.x}, ${node.y - 24})`}>
                      <rect
                        x="-68"
                        y="-28"
                        width="136"
                        height="54"
                        rx="12"
                        fill={
                          selected === node.title
                            ? "#243f1a"
                            : node.active
                              ? "#142210"
                              : "#111610"
                        }
                        stroke={
                          selected === node.title
                            ? "#cdffad"
                            : node.active
                              ? "#9fe870"
                              : "#3d4a3a"
                        }
                        strokeWidth={selected === node.title ? 2.2 : 1.5}
                      />
                      <text
                        x="0"
                        y="-6"
                        textAnchor="middle"
                        fill="#c5edab"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {node.title}
                      </text>
                      <text
                        x="0"
                        y="16"
                        textAnchor="middle"
                        fill={node.active ? "#edf6e6" : "#6b7867"}
                        fontSize="15"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {node.val.length > 13
                          ? node.val.slice(0, 12) + "…"
                          : node.val}
                      </text>
                    </g>
                  </g>
                ))}
              </g>
            ) : (
              /* 3D Isometric Human Participant Communication Scene */
              <g>
                {/* Raised 3D extruded pedestals */}
                <IsometricPlatform
                  x={195}
                  y={270}
                  w={200}
                  h={76}
                  depth={22}
                  accent="#9fe870"
                  glow={aliceState !== "idle"}
                />
                <IsometricPlatform
                  x={725}
                  y={270}
                  w={200}
                  h={76}
                  depth={22}
                  accent="#9fe870"
                  glow={bobState !== "idle"}
                />
                {showEve && (
                  <IsometricPlatform
                    x={460}
                    y={360}
                    w={160}
                    h={54}
                    depth={16}
                    accent="#ffa7a9"
                    tint="#2d1719"
                    sideLeft="#211012"
                    sideRight="#170b0d"
                  />
                )}
                {isTrust && (
                  <IsometricPlatform
                    x={460}
                    y={132}
                    w={150}
                    h={46}
                    depth={14}
                    accent="#9fe870"
                    tint="#193112"
                    glow
                  />
                )}

                {/* Ground reflection arcs */}
                <path
                  d="M275 268 Q460 220 645 268"
                  fill="none"
                  stroke="#9fe870"
                  strokeOpacity="0.16"
                  strokeWidth="8"
                />

                {/* Primary 3D Arched Alice -> Bob message pathway */}
                <path
                  id="vt-3d-arc-ab"
                  d="M272 180 Q460 72 648 180"
                  fill="none"
                  stroke="#9fe870"
                  strokeWidth="2.8"
                  className="vt-dash-flow"
                  style={{
                    animationDuration: flowDuration,
                    animationPlayState: playing ? "running" : "paused",
                  }}
                  markerEnd="url(#vt-arrow-green)"
                />
                <text
                  x="460"
                  y="108"
                  textAnchor="middle"
                  fill="#cdffad"
                  fontSize="13"
                  fontWeight="700"
                >
                  {values.ciphertext
                    ? `Ciphertext c = ${values.ciphertext}`
                    : "Encrypted 3D pathway"}
                </text>

                {/* Return 3D Arched Bob -> Alice public-key pathway */}
                <path
                  id="vt-3d-arc-ba"
                  d="M648 238 Q460 296 272 238"
                  fill="none"
                  stroke="#c5edab"
                  strokeOpacity="0.82"
                  strokeWidth="2"
                  className="vt-dash-flow-reverse"
                  style={{
                    animationDuration: flowDuration,
                    animationPlayState: playing ? "running" : "paused",
                  }}
                  markerEnd="url(#vt-arrow-soft)"
                />
                <text
                  x="460"
                  y="286"
                  textAnchor="middle"
                  fill="#9fb88f"
                  fontSize="11.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {values.publicKey
                    ? `Public key ${values.publicKey}`
                    : "Bob’s public key (e, n)"}
                </text>

                {/* Floating 3D traveling packet pill along Alice -> Bob arc */}
                {(playing || completed) &&
                  (isSend || isEncrypt || isDecrypt || scene.slug === "start" || scene.slug === "actors") && (
                    <g>
                      <animateMotion
                        dur={packetDuration}
                        repeatCount={playing ? "indefinite" : "1"}
                        fill="freeze"
                        path="M272 180 Q460 72 648 180"
                      />
                      <rect
                        x="-56"
                        y="-16"
                        width="112"
                        height="32"
                        rx="16"
                        fill="#163300"
                        stroke="#9fe870"
                        strokeWidth="2.2"
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#cdffad"
                        fontSize="12.5"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {values.ciphertext
                          ? `c = ${values.ciphertext}`
                          : "ciphertext"}
                      </text>
                    </g>
                  )}

                {/* Floating 3D traveling public key along Bob -> Alice arc */}
                {(playing || completed) && isShare && (
                  <g>
                    <animateMotion
                      dur={packetDuration}
                      repeatCount={playing ? "indefinite" : "1"}
                      fill="freeze"
                      path="M648 238 Q460 296 272 238"
                    />
                    <rect
                      x="-60"
                      y="-16"
                      width="120"
                      height="32"
                      rx="16"
                      fill="#163300"
                      stroke="#c5edab"
                      strokeWidth="2"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#edf6e6"
                      fontSize="11.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {values.publicKey ?? "(e, n)"}
                    </text>
                  </g>
                )}

                {/* Eve tap line + floating WHAT EVE CAPTURES card */}
                {showEve && (
                  <g>
                    <path
                      d="M460 128 L460 300"
                      stroke="#ffa7a9"
                      strokeWidth="1.9"
                      strokeDasharray="5 6"
                      markerEnd="url(#vt-arrow-eve)"
                    />
                    <g transform="translate(460, 326) scale(0.68)">
                      <ParticipantIllustration
                        role="eve"
                        label="Eve"
                        sublabel="Passive observer"
                        value={
                          values.ciphertext
                            ? `sees c=${values.ciphertext}`
                            : "watches channel"
                        }
                        state={selected === "Eve" ? "error" : "idle"}
                        selected={selected === "Eve"}
                        onClick={() => onSelect("Eve")}
                      />
                    </g>
                    {/* Floating inspection card inspired by reference UX */}
                    <g transform="translate(36, 326)">
                      <rect
                        width="206"
                        height="74"
                        rx="12"
                        fill="#1f1415"
                        stroke="#ffa7a9"
                        strokeOpacity="0.65"
                        strokeWidth="1.2"
                      />
                      <text
                        x="12"
                        y="20"
                        fill="#ffa7a9"
                        fontSize="10"
                        fontWeight="700"
                        letterSpacing="0.08em"
                      >
                        WHAT EVE CAPTURES
                      </text>
                      <text
                        x="12"
                        y="42"
                        fill="#edf6e6"
                        fontSize="12"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {values.ciphertext
                          ? `cipher: ${values.ciphertext}`
                          : "cipher: awaiting"}
                      </text>
                      <text x="12" y="60" fill="#c7a9ac" fontSize="10.5">
                        Plaintext hidden without d
                      </text>
                    </g>
                  </g>
                )}

                {/* CA node on trust scenes */}
                {isTrust && (
                  <g>
                    <path
                      d="M460 132 L645 170 M460 132 L275 170"
                      stroke="#9fe870"
                      strokeWidth="1.8"
                      strokeDasharray="5 6"
                      markerEnd="url(#vt-arrow-green)"
                    />
                    <g transform="translate(460, 82) scale(0.68)">
                      <ParticipantIllustration
                        role="ca"
                        label="Certificate Authority"
                        sublabel={values.caIssuer ?? "Local ECDSA P-256"}
                        state={
                          values.trustVerdict === "rejected"
                            ? "error"
                            : values.trustVerdict === "trusted"
                              ? "success"
                              : selected === "CA"
                                ? "active"
                                : "verifying"
                        }
                        selected={selected === "CA"}
                        onClick={() => onSelect("CA")}
                      />
                    </g>
                  </g>
                )}

                {/* Alice upright on left 3D pedestal */}
                <g transform="translate(195, 198)">
                  <ParticipantIllustration
                    role="alice"
                    label="Alice"
                    sublabel="Sender"
                    value={values.message ? `m = ${values.message}` : "Plaintext m"}
                    state={aliceState}
                    selected={selected === "Alice"}
                    onClick={() => onSelect("Alice")}
                  />
                </g>

                {/* Bob upright on right 3D pedestal */}
                <g transform="translate(725, 198)">
                  <ParticipantIllustration
                    role="bob"
                    label="Bob"
                    sublabel="Recipient"
                    value={
                      isDecrypt && values.recovered
                        ? `m′ = ${values.recovered}`
                        : values.privateKey
                          ? "Private key kept"
                          : "Owns key pair"
                    }
                    state={bobState}
                    selected={selected === "Bob"}
                    onClick={() => onSelect("Bob")}
                  />
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Centered Paused overlay pill */}
        {!playing && (
          <button
            type="button"
            className="vt-paused-overlay"
            onClick={onTogglePlay}
            aria-label="Resume animation"
          >
            ▶ Paused
          </button>
        )}

        {/* Bottom overlay legend, caption, and camera tools */}
        <div className="vt-canvas-overlay-bottom">
          <div className="vt-canvas-legend">
            <span className="vt-dot" />
            <span>
              {playing
                ? "Drag to orbit 3D · scroll to zoom · double-click to reset"
                : "Paused · drag to orbit 3D · click Resume"}
            </span>
          </div>
          {showCaptions && (
            <div className="vt-caption-pill" role="status" aria-live="polite">
              {activeCaption}
            </div>
          )}
          <div className="vt-canvas-tools">
            <button
              type="button"
              className="vt-canvas-btn"
              onClick={onTogglePlay}
            >
              {playing ? "Pause" : "Play"}
            </button>
            {isTransformed && (
              <button
                type="button"
                className="vt-canvas-btn"
                onClick={handleReset}
              >
                Reset view
              </button>
            )}
            <button
              type="button"
              className="vt-canvas-btn"
              onClick={onToggleFullscreen}
            >
              {isFullscreen ? "Exit" : "Expand"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
