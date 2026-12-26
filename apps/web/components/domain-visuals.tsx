import React from "react";

export function DomainIcon({ slug }: { slug: string }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (slug) {
    case "cryptography":
      return (
        <svg {...props}>
          <rect x="5" y="10" width="14" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2" />
        </svg>
      );
    case "software":
      return (
        <svg {...props}>
          <path d="m8 9-4 3 4 3m8-6 4 3-4 3m-3-9-2 12" />
        </svg>
      );
    case "hardware":
      return (
        <svg {...props}>
          <rect x="7" y="7" width="10" height="10" rx="2" />
          <path d="M10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4" />
        </svg>
      );
    case "network":
      return (
        <svg {...props}>
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="6" cy="18" r="2.2" />
          <circle cx="18" cy="18" r="2.2" />
          <path d="M11 7 7 16m6-9 4 9m-9 2h8" />
        </svg>
      );
    case "cloud":
      return (
        <svg {...props}>
          <path d="M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.6 3.5 3.5 0 0 0 6.5 18Z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M12 3 5 6v6c0 4.5 3 8 7 9 4-1 7-4.5 7-9V6l-7-3Z" />
        </svg>
      );
  }
}

export function DomainVisual({ slug, exchange }: {
  slug: string;
  exchange?: {message: string; ciphertext: string; recovered: string} | null;
}) {
  switch (slug) {
    case "cryptography":
      return (
        <svg
          viewBox="0 0 320 220"
          fill="none"
          aria-hidden="true"
          role="presentation"
        >
          <rect
            x="24"
            y="72"
            width="84"
            height="76"
            rx="14"
            stroke="#9fe870"
            strokeWidth="2"
            fill="rgba(159,232,112,0.08)"
          />
          <text
            x="66"
            y="108"
            textAnchor="middle"
            fill="#edf6e6"
            fontSize="14"
            fontWeight="700"
          >
            Alice
          </text>
          <text
            x="66"
            y="128"
            textAnchor="middle"
            fill="#9fe870"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            m = {exchange === undefined ? "65" : exchange?.message ?? "–"}
          </text>
          <rect
            x="212"
            y="72"
            width="84"
            height="76"
            rx="14"
            stroke="#9fe870"
            strokeWidth="2"
            fill="rgba(159,232,112,0.08)"
          />
          <text
            x="254"
            y="108"
            textAnchor="middle"
            fill="#edf6e6"
            fontSize="14"
            fontWeight="700"
          >
            Bob
          </text>
          <text
            x="254"
            y="128"
            textAnchor="middle"
            fill="#9fe870"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            m = {exchange === undefined ? "65" : exchange?.recovered ?? "–"}
          </text>
          <path
            d="M112 96h96"
            stroke="#9fe870"
            strokeWidth="2"
            className={exchange === undefined ? "p1f-flow-line" : undefined}
          />
          <path
            d="M208 128h-96"
            stroke="#c5edab"
            strokeWidth="1.6"
            strokeOpacity="0.65"
            strokeDasharray="4 6"
          />
          <circle
            cx="160"
            cy="96"
            r="16"
            fill="#163300"
            stroke="#9fe870"
            strokeWidth="2"
            className={exchange === undefined ? "p1f-pulse-node" : undefined}
          />
          <rect
            x="154"
            y="95"
            width="12"
            height="9"
            rx="2"
            stroke="#9fe870"
            strokeWidth="1.6"
          />
          <path
            d="M157 95v-2.5a3 3 0 0 1 6 0V95"
            stroke="#9fe870"
            strokeWidth="1.6"
          />
          <text
            x="160"
            y="62"
            textAnchor="middle"
            fill="#c5edab"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            c = {exchange === undefined ? "2790" : exchange?.ciphertext ?? "–"}
          </text>
          <text
            x="160"
            y="156"
            textAnchor="middle"
            fill="#9fb88f"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            public key (17, 3233)
          </text>
        </svg>
      );
    case "software":
      return (
        <svg viewBox="0 0 320 220" fill="none" aria-hidden="true">
          <rect
            x="56"
            y="38"
            width="208"
            height="144"
            rx="16"
            stroke="#9fe870"
            strokeWidth="2"
            fill="rgba(159,232,112,0.06)"
          />
          <path
            d="M56 72h208"
            stroke="#9fe870"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          <circle cx="80" cy="55" r="4" fill="#9fe870" />
          <circle cx="96" cy="55" r="4" fill="#c5edab" fillOpacity="0.5" />
          <path
            d="M112 106l-22 18 22 18M208 106l22 18-22 18M172 96l-24 56"
            stroke="#9fe870"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="p1f-pulse-node"
          />
        </svg>
      );
    case "hardware":
      return (
        <svg viewBox="0 0 320 220" fill="none" aria-hidden="true">
          <rect
            x="104"
            y="54"
            width="112"
            height="112"
            rx="18"
            stroke="#9fe870"
            strokeWidth="2.2"
            fill="rgba(159,232,112,0.08)"
          />
          <rect
            x="130"
            y="80"
            width="60"
            height="60"
            rx="10"
            stroke="#c5edab"
            strokeDasharray="5 5"
            strokeWidth="1.6"
            className="p1f-pulse-node"
          />
          {[76, 102, 128, 154].map((y) => (
            <React.Fragment key={y}>
              <path
                d={`M64 ${y}h40M216 ${y}h40`}
                stroke="#9fe870"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </React.Fragment>
          ))}
          {[126, 160, 194].map((x) => (
            <React.Fragment key={x}>
              <path
                d={`M${x} 24v30M${x} 166v30`}
                stroke="#9fe870"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </React.Fragment>
          ))}
        </svg>
      );
    case "network":
      return (
        <svg viewBox="0 0 320 220" fill="none" aria-hidden="true">
          <path
            d="M78 148L160 56l82 92H78Z"
            stroke="#9fe870"
            strokeWidth="2"
            className="p1f-flow-line"
          />
          <path
            d="M160 56v110"
            stroke="#c5edab"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeDasharray="4 6"
          />
          {[
            [160, 56],
            [78, 148],
            [242, 148],
            [160, 166],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i === 0 ? 14 : 11}
              fill="#163300"
              stroke="#9fe870"
              strokeWidth="2.2"
              className="p1f-pulse-node"
            />
          ))}
        </svg>
      );
    case "cloud":
      return (
        <svg viewBox="0 0 320 220" fill="none" aria-hidden="true">
          <circle
            cx="160"
            cy="112"
            r="84"
            stroke="#9fe870"
            strokeOpacity="0.3"
            strokeWidth="1.6"
            strokeDasharray="6 8"
          />
          <path
            d="M98 142h124a30 30 0 0 0 6-59.4A42 42 0 0 0 146 72a28 28 0 0 0-48 70Z"
            stroke="#9fe870"
            strokeWidth="2.4"
            fill="rgba(159,232,112,0.08)"
            className="p1f-pulse-node"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 320 220" fill="none" aria-hidden="true">
          <path
            d="M160 28L76 58v56c0 46 34 74 84 86 50-12 84-40 84-86V58l-84-30Z"
            stroke="#9fe870"
            strokeWidth="2.8"
            fill="rgba(159,232,112,0.08)"
          />
          <circle
            cx="160"
            cy="114"
            r="44"
            stroke="#9fe870"
            strokeWidth="2.2"
            strokeDasharray="5 7"
          />
          <path
            d="M138 115l15 15 31-33"
            stroke="#9fe870"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="p1f-pulse-node"
          />
        </svg>
      );
  }
}
