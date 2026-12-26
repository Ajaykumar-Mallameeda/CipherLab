# CipherLab design system

Use the forest and lime identity with Inter for instruction and JetBrains Mono for operands and traces. The visual focal point is the stage, with Alice and Bob and their operation carrying the color. Keep navigation, inspector and playback quietly differentiated. Place evidence beside the action that generated it.

The [shared tokens](packages/design-system/tokens.css) map surface, foreground, boundary and focus from the original palette. Semantic workbench colors distinguish invalid, failed and completed states alongside text. Wise reads the same role aliases at its theme boundary. Workbench components use the inherited theme, a 44 px control target and a responsive single column when the stage and inspector cannot fit side by side.

| Element | State treatment |
|---|---|
| Parameter input | Persistent label, explicit field-level feedback, programmatic description and invalid state; keep the user's entry. |
| Stage status | Idle, ready, running, paused, invalid, completed, failed and cancelled use explicit words. Announce the active status only. |
| Result | Exact strings, named terms, wrapping for narrow screens. Blank or waiting output describes the current state. |
| Trace | In-order list with operation, state and value or reason where present. |
| Actor | Visible original name and role; respect the equivalent textual view. |
| Transport | One compact, keyboard-operable action group; only show meaningful actions. |
| Dialog | Native modal, accessible title, Escape close and focus return. |
| Empty and disabled | Explain the missing input, selection or records. Leave disabled controls visibly unavailable. |

Use the development component preview to exercise the states without changing experimental data. The proof shows synthetic values explicitly. Follow the approved product layouts and use the individual phase reports for changes to existing surfaces.
