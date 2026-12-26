"use client";

import { useEffect, useId, type RefObject } from "react";

const mathTiles = [
  ["p", 24, 45, "Prime p"],
  ["q", 24, 142, "Prime q"],
  ["n", 213, 45, "Modulus n"],
  ["phi", 213, 142, "Totient φ(n)"],
  ["e", 402, 45, "Public e"],
  ["d", 402, 142, "Private d"],
  ["public", 591, 45, "Public key"],
  ["private", 591, 142, "Private key"],
] as const;

const mathWires = [
  ["M166 74H213", "p", "n"],
  ["M166 171H213", "q", "phi"],
  ["M166 74H188V159H213", "p", "phi"],
  ["M166 171H181V86H213", "q", "n"],
  ["M355 171H377V74H402", "phi", "e"],
  ["M355 171H402", "phi", "d"],
  ["M473 103V142", "e", "d"],
  ["M544 74H591", "e", "public"],
  ["M544 171H591", "d", "private"],
  ["M284 45V25H662V45", "n", "public"],
  ["M284 103V228H662V200", "n", "private"],
] as const;

const icons = {
  number: "M5 3h14v18H5zm3 5h8m-8 5h1m3 0h1m3 0h1m-9 4h1m3 0h5",
  key: "M9 14a5 5 0 1 1 4.7-6.7L22 7v4h-3v3h-4l-2.3 1.3A5 5 0 0 1 9 14zM7 10h.1",
  private: "M7 11V7a5 5 0 1 1 10 0v4M5 11h14v10H5zm7 4v2",
  person:
    "M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-3a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3",
  message: "M3 5h18v14H3zm0 1 9 7 9-7",
  certificate: "M5 2h14v15H5zm3 4h8m-8 3h6m-2 4 2 2 2-2 1 8-3-2-3 2z",
};

const motionRoutes: Record<
  string,
  readonly (readonly [string, string, string])[]
> = {
  primes: [
    ["M96 90V173", "p", "p = "],
    ["M96 173V90", "q", "q = "],
  ],
  modulus: [
    ["M96 96H282", "p", "p = "],
    ["M96 192H174V112L282 96", "q", "q = "],
  ],
  totient: [["M167 192H285", "phi", "φ = "]],
  exponent: [["M300 192H377V97H474", "e", "e = "]],
  inverse: [["M473 98V192", "d", "d = "]],
  keys: [
    ["M475 98H665", "public", ""],
    ["M475 193H665", "private", ""],
  ],
  share: [["M554 207H212", "public", ""]],
  encrypt: [["M114 151H202", "cipherPrepared", "c = "]],
  send: [["M224 151H540", "cipher", ""]],
  decrypt: [["M626 204V151", "recovered", ""]],
  authority: [["M605 182L538 95 380 67V198", "certificate", ""]],
  trust: [["M380 198H147", "verdict", ""]],
};

export function LessonDiagram({
  kind,
  values,
  selected,
  onSelect,
  channelRef,
  motion,
  trustVerdict,
  trustChecks,
}: {
  kind: "math" | "channel" | "trust";
  values: Record<string, string | undefined>;
  selected?: string;
  onSelect: (label: string) => void;
  channelRef?: RefObject<SVGSVGElement | null>;
  motion?: { id: number; scene: string };
  trustVerdict?: "trusted" | "rejected";
  trustChecks?: {
    signature: boolean;
    issuer: boolean;
    identity: boolean;
    validity: boolean;
    key: boolean;
  };
}) {
  const id = useId();
  const motionId = motion?.id;
  const motionScene = motion?.scene;
  useEffect(() => {
    if (
      motionId === undefined ||
      !motionScene ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    channelRef?.current
      ?.querySelectorAll<SVGAnimationElement>(
        ".learning-packet animateMotion, .learning-packet animate",
      )
      .forEach((animation) => animation.beginElement());
  }, [channelRef, motionId, motionScene]);
  const description = {
    math: "Two primes lead to the modulus, totient, exponents, and Bob’s key pair.",
    channel:
      "Alice sends ciphertext to Bob. Bob sends his public key back to Alice.",
    trust:
      "Bob requests a signed certificate. Alice verifies the binding using the issuer’s public key.",
  }[kind];
  function wire(path: string, active = false, failed = false) {
    const state = failed ? "failed" : active ? "active" : "idle";
    return (
      <path
        key={path}
        d={path}
        className="lesson-wire"
        data-state={state}
        markerEnd={"url(#" + id + state + ")"}
      />
    );
  }
  function tile(
    node: string,
    x: number,
    y: number,
    width: number,
    title: string,
    icon: keyof typeof icons,
    fallback = "—",
    name = title,
  ) {
    const value = values[node] ?? fallback;
    return (
      <g
        key={node}
        transform={"translate(" + x + " " + y + ")"}
        className="lesson-diagram-node"
        role="button"
        tabIndex={0}
        aria-label={name}
        aria-describedby={id + node + "-value"}
        aria-pressed={selected === title}
        onClick={() => onSelect(title)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onSelect(title);
        }}
      >
        <rect
          width={width}
          height="58"
          rx="8"
          data-active={Boolean(values[node])}
        />
        <path
          transform="translate(12 19) scale(.82)"
          d={icons[icon]}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        />
        <text x="41" y="23" fontSize="14">
          {title}
        </text>
        <text
          id={id + node + "-value"}
          x="41"
          y="43"
          className="lesson-diagram-value"
          fontSize={Math.min(13, (width - 47) / (value.length * 0.65))}
        >
          {value}
        </text>
      </g>
    );
  }
  function boundary(x: number, title: string, workspace: string) {
    return (
      <g>
        <rect
          x={x}
          y="42"
          width="223"
          height="264"
          rx="13"
          className="lesson-diagram-boundary"
        />
        <text x={x + 16} y="270" fontSize="16">
          {title}
        </text>
        <text
          x={x + 16}
          y="288"
          fontSize="12"
          className="lesson-diagram-caption"
        >
          {workspace}
        </text>
      </g>
    );
  }
  return (
    <svg
      ref={channelRef}
      className="lesson-diagram"
      viewBox="0 0 760 340"
      role="group"
      aria-labelledby={id + "title"}
    >
      <title id={id + "title"}>{description}</title>
      <defs>
        <pattern
          id={id + "grid"}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path d="M20 0H0V20" className="lesson-diagram-grid" fill="none" />
        </pattern>
        {[
          ["idle", "#a2ab9e"],
          ["active", "#c5edab"],
          ["failed", "#ffa7a9"],
        ].map(([state, color]) => (
          <marker
            key={state}
            id={id + state}
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="m1 1 5 3-5 3" fill="none" stroke={color} />
          </marker>
        ))}
      </defs>
      <rect width="760" height="340" fill={"url(#" + id + "grid)"} />
      {kind === "math" && (
        <g transform="translate(0 22)">
          {mathWires.map(([path, start, end]) =>
            wire(path, Boolean(values[start] && values[end])),
          )}
          {mathTiles.map(([node, x, y, title]) =>
            tile(
              node,
              x,
              y,
              142,
              title,
              node === "d" || node === "private"
                ? "private"
                : node === "e" || node === "public"
                  ? "key"
                  : "number",
            ),
          )}
          {[
            "Inputs",
            "Shared mathematics",
            "Exponents",
            "Bob’s output keys",
          ].map((label, index) => (
            <text
              key={label}
              x={24 + index * 189}
              y="267"
              fontSize="14"
              className="lesson-diagram-caption"
            >
              {label}
            </text>
          ))}
        </g>
      )}
      {kind === "channel" && (
        <>
          {boundary(22, "Sender boundary", "Alice’s workspace")}
          {boundary(515, "Recipient boundary", "Bob’s workspace")}
          {wire("M245 151H515", Boolean(values.cipher))}
          {wire("M515 207H245", Boolean(values.public))}
          <text
            x="380"
            y="134"
            textAnchor="middle"
            fontSize="14"
            className="lesson-diagram-caption"
          >
            Message channel
          </text>
          <text
            x="380"
            y="176"
            textAnchor="middle"
            fontSize="14"
            className="lesson-diagram-value"
          >
            {values.cipher ?? "Ciphertext →"}
          </text>
          <text
            x="380"
            y="231"
            textAnchor="middle"
            fontSize="14"
            className="lesson-diagram-value"
          >
            {values.public ?? "← Public key"}
          </text>
          {tile(
            "alice",
            38,
            59,
            191,
            "Alice",
            "person",
            "Sender",
            "Alice Sender",
          )}
          {tile(
            "bob",
            531,
            59,
            191,
            "Bob",
            "person",
            "Recipient",
            "Bob Recipient",
          )}
          {tile("message", 38, 122, 191, "Plaintext", "message", "Message m")}
          {tile(
            "public",
            38,
            187,
            191,
            "Public key",
            "key",
            "Bob’s shareable key",
          )}
          {values.recovered
            ? tile("recovered", 531, 122, 191, "Recovered message", "message")
            : tile(
                "cipher",
                531,
                122,
                191,
                "Ciphertext",
                "message",
                "Awaiting delivery",
              )}
          {tile(
            "private",
            531,
            187,
            191,
            "Private key",
            "private",
            "Stays with Bob",
          )}
        </>
      )}
      {kind === "trust" && (
        <>
          {wire("M608 169C592 102 525 66 470 66", Boolean(values.certificate))}
          {wire(
            "M295 66C219 66 154 103 146 169",
            trustChecks?.issuer === true,
            trustChecks?.issuer === false,
          )}
          {wire(
            "M380 95V169",
            Boolean(values.certificate),
            trustChecks?.validity === false,
          )}
          {wire(
            "M294 198H240",
            trustVerdict === "trusted",
            Boolean(
              trustChecks &&
              (!trustChecks.signature ||
                !trustChecks.identity ||
                !trustChecks.key),
            ),
          )}
          <text
            x="551"
            y="119"
            textAnchor="middle"
            fontSize="13"
            className="lesson-diagram-caption"
          >
            Identity + key
          </text>
          <text
            x="203"
            y="119"
            textAnchor="middle"
            fontSize="13"
            className="lesson-diagram-caption"
          >
            Issuer public key
          </text>
          {tile("ca", 295, 37, 175, "Authority (CA)", "certificate", "Issuer")}
          {tile("alice", 40, 169, 200, "Alice", "person", "Trusts Campus CA")}
          {tile(
            "certificate",
            294,
            169,
            172,
            "Certificate",
            "certificate",
            "Awaiting issuance",
          )}
          {tile(
            "public",
            520,
            169,
            200,
            "Bob",
            "person",
            "Certificate subject",
          )}
          <text
            x="380"
            y="267"
            textAnchor="middle"
            fontSize="17"
            className="lesson-diagram-caption"
            data-verdict={trustVerdict}
          >
            {trustVerdict === "trusted"
              ? "Certificate trusted"
              : trustVerdict === "rejected"
                ? "Certificate rejected"
                : values.certificate
                  ? "Identity bound to a public key"
                  : "Certificate request"}
          </text>
        </>
      )}
      {motion &&
        motionRoutes[motion.scene]?.map(([path, valueKey, prefix]) => {
          const value = values[valueKey];
          if (!value) return null;
          const label = prefix + value;
          const width = Math.max(70, label.length * 8 + 18);
          return (
            <g
              key={motion.id + ":" + valueKey}
              className="learning-packet"
              opacity="0"
              aria-hidden="true"
            >
              <rect
                x={-width / 2}
                y="-13"
                width={width}
                height="26"
                rx="6"
                fill="#c5edab"
              />
              <text
                textAnchor="middle"
                y="5"
                fontSize="13"
                style={{ fill: "#171717" }}
              >
                {label}
              </text>
              <animateMotion
                begin="indefinite"
                dur="1.05s"
                path={path}
                calcMode="spline"
                keyTimes="0;1"
                keyPoints="0;1"
                keySplines=".24 .68 .3 1"
                fill="freeze"
              />
              <animate
                begin="indefinite"
                attributeName="opacity"
                dur="1.05s"
                values=".12;1;1;0"
                keyTimes="0;.2;.8;1"
                fill="freeze"
              />
            </g>
          );
        })}
    </svg>
  );
}
