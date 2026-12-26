import React from "react";

export type ParticipantRole = "alice" | "bob" | "eve" | "relay" | "ca";
export type ParticipantState =
  | "idle"
  | "active"
  | "preparing"
  | "encrypting"
  | "sending"
  | "receiving"
  | "decrypting"
  | "verifying"
  | "success"
  | "error";

const stateAccent: Record<ParticipantState, string> = {
  idle: "#4a5846",
  active: "#9fe870",
  preparing: "#c5edab",
  encrypting: "#9fe870",
  sending: "#9fe870",
  receiving: "#9fe870",
  decrypting: "#9fe870",
  verifying: "#c5edab",
  success: "#9fe870",
  error: "#ffa7a9",
};

const stateBadgeText: Partial<Record<ParticipantState, string>> = {
  preparing: "Preparing",
  encrypting: "Encrypting",
  sending: "Sending",
  receiving: "Receiving",
  decrypting: "Decrypting",
  verifying: "Verifying",
  success: "Verified",
  error: "Error",
};

/**
 * Original CipherLab vector character & system-node illustrations.
 * Designed in Wise Unified dark-instrument palette (#9fe870, #edf6e6, #163300).
 */
export function ParticipantIllustration({
  role,
  label,
  sublabel,
  value,
  state = "idle",
  selected = false,
  onClick,
}: {
  role: ParticipantRole;
  label: string;
  sublabel?: string;
  value?: string;
  state?: ParticipantState;
  selected?: boolean;
  onClick?: () => void;
}) {
  const stroke = selected ? "#cdffad" : stateAccent[state];
  const badge = stateBadgeText[state];

  return (
    <g
      className="vt-participant"
      role="button"
      tabIndex={0}
      aria-label={`${label}${sublabel ? ` (${sublabel})` : ""}${value ? `, ${value}` : ""}`}
      data-role={role}
      data-state={state}
      data-selected={selected}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      {/* Card backdrop */}
      <rect
        x="-74"
        y="-78"
        width="148"
        height="156"
        rx="18"
        fill={selected ? "#23391b" : "#182216"}
        stroke={stroke}
        strokeWidth={selected ? 2.6 : 1.8}
      />

      {/* Character avatar ring */}
      <circle
        cx="0"
        cy="-20"
        r="34"
        fill={role === "eve" ? "#2d1d1f" : "#10210b"}
        stroke={stroke}
        strokeWidth="1.8"
      />

      {role === "alice" && (
        /* Original recognizable female character (Alice) */
        <g aria-hidden="true">
          {/* Shoulder-length styled hair behind */}
          <path
            d="M-19 -20c0-14 8-22 19-22s19 8 19 22v12c0 4-3 6-6 6h-26c-3 0-6-2-6-6v-12Z"
            fill="#56734d"
          />
          {/* Shoulders / top */}
          <path
            d="M-21 10c2-11 10-16 21-16s19 5 21 16"
            fill="#9fe870"
            fillOpacity="0.88"
          />
          {/* Collar V-accent */}
          <path
            d="M-7 -6 0 3 7 -6"
            fill="none"
            stroke="#163300"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Face */}
          <circle cx="0" cy="-21" r="12.5" fill="#f3dfc9" />
          {/* Side-swept bangs */}
          <path
            d="M-13 -23c2-9 9-13 18-12 5 1 8 4 8 8-6-2-12-2-18 1-3 1-6 2-8 3Z"
            fill="#354d2d"
          />
          {/* Eyes */}
          <circle cx="-4.5" cy="-20" r="1.4" fill="#163300" />
          <circle cx="4.5" cy="-20" r="1.4" fill="#163300" />
          {/* Gentle smile */}
          <path
            d="M-3.5 -14.5c2 2 5 2 7 0"
            fill="none"
            stroke="#5c3d2e"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Small earring dots */}
          <circle cx="-12.5" cy="-17" r="1.5" fill="#9fe870" />
          <circle cx="12.5" cy="-17" r="1.5" fill="#9fe870" />
        </g>
      )}

      {role === "bob" && (
        /* Original recognizable male character (Bob) */
        <g aria-hidden="true">
          {/* Shoulders / jacket */}
          <path
            d="M-22 10c2-11 10-16 22-16s20 5 22 16"
            fill="#c5edab"
            fillOpacity="0.85"
          />
          {/* Shirt & lapel */}
          <path d="M-6 -6 0 5 6 -6Z" fill="#163300" />
          <path
            d="M-12 -5-5 5M12 -5 5 5"
            stroke="#163300"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Neck */}
          <rect x="-4" y="-11" width="8" height="6" rx="2" fill="#e9cfb4" />
          {/* Face (slightly broader jaw) */}
          <rect x="-12" y="-33" width="24" height="24" rx="10" fill="#edd5bc" />
          {/* Short neat hair */}
          <path
            d="M-12 -24c0-9 5-14 12-14s12 5 12 14c-3-4-7-6-12-6s-9 2-12 6Z"
            fill="#283823"
          />
          {/* Eyes & subtle brows */}
          <path
            d="M-7 -24h4M3 -24h4"
            stroke="#283823"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="-4.5" cy="-20.5" r="1.4" fill="#163300" />
          <circle cx="4.5" cy="-20.5" r="1.4" fill="#163300" />
          {/* Smile */}
          <path
            d="M-3.5 -15c2 1.8 5 1.8 7 0"
            fill="none"
            stroke="#5c3d2e"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {role === "eve" && (
        /* Distinct observer character (Eve) */
        <g aria-hidden="true">
          <path
            d="M-21 10c2-11 10-16 21-16s19 5 21 16"
            fill="#4d2e31"
            stroke="#ffa7a9"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="-21" r="12" fill="#e8d0c4" />
          <path
            d="M-15 -22c0-11 7-17 15-17s15 6 15 17l-4-2c-4-3-8-4-11-4s-7 1-11 4l-4 2Z"
            fill="#3a1f22"
          />
          {/* Dark sunglasses / observer visor */}
          <rect x="-9" y="-24" width="7.5" height="5" rx="1.5" fill="#1b1113" />
          <rect x="1.5" y="-24" width="7.5" height="5" rx="1.5" fill="#1b1113" />
          <path d="M-1.5 -21.5h3" stroke="#ffa7a9" strokeWidth="1.2" />
        </g>
      )}

      {role === "relay" && (
        <g aria-hidden="true">
          <rect
            x="-16"
            y="-34"
            width="32"
            height="28"
            rx="6"
            fill="#22331c"
            stroke="#9fe870"
            strokeWidth="1.8"
          />
          <path
            d="M-9 -25h18M-9 -19h18M-9 -13h10"
            stroke="#9fe870"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="8" cy="-13" r="1.8" fill="#9fe870" />
        </g>
      )}

      {role === "ca" && (
        <g aria-hidden="true">
          <path
            d="M0 -42l18 7v13c0 11-8 19-18 22-10-3-18-11-18-22v-13l18-7Z"
            fill="#213a19"
            stroke="#9fe870"
            strokeWidth="2"
          />
          <path
            d="M-7 -20l5 5 10-10"
            fill="none"
            stroke="#9fe870"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Name */}
      <text
        x="0"
        y="32"
        textAnchor="middle"
        fill="#edf6e6"
        fontSize="16"
        fontWeight="700"
      >
        {label}
      </text>

      {/* Role sublabel */}
      {sublabel && (
        <text x="0" y="50" textAnchor="middle" fill="#b7c9ac" fontSize="12">
          {sublabel}
        </text>
      )}

      {/* Live value readout inside participant card */}
      {value && (
        <text
          x="0"
          y="67"
          textAnchor="middle"
          fill="#9fe870"
          fontSize="12"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="600"
        >
          {value.length > 18 ? value.slice(0, 17) + "…" : value}
        </text>
      )}

      {/* Contextual state pill above card */}
      {badge && (
        <g transform="translate(0, -92)">
          <rect
            x="-44"
            y="-12"
            width="88"
            height="22"
            rx="11"
            fill={state === "error" ? "#4c1b1e" : "#163300"}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fill={state === "error" ? "#ffa7a9" : "#cdffad"}
            fontSize="11"
            fontWeight="700"
          >
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}
