# P1-X design system specification

Extracted from the approved HTML and initial Chrome baseline. Implementation status is tracked in [P1X progress](P1X_PROGRESS.md).

| Role | Original value or behavior |
|---|---|
| Interface type | Inter. The dashboard baseline resolves at 14 px with 21 px line height. Display heading is 64 px with 67.2 px line height at 1440 × 900. |
| Technical type | JetBrains Mono for formulas and computation readouts. The converter formula uses 13 px. |
| Light surfaces | Paper `#fff`, soft `#e8ebe6`, border `#c9cec4`, ink `#0e0f0c`, body `#454745`. |
| Dark surfaces | Paper `#1b221b`, page `#121812`, surface `#273127`, border `#465346`, ink `#edf3e9`, body `#bdc9b8`. |
| Focus | The original converter highlights the complete editable amount with a 2 px outline and 3 px offset. An invalid input also changes the amount border and preserves the message. |
| Shell | 224 px fixed desktop navigation rail, 64 px sticky top bar, 24 px toolbar inset and 10 px toolbar gap. Sidebar becomes a drawer at the prototype's 900 px mobile breakpoint. |
| Dashboard | At 1440 × 900, the 1116 px content region starts at x=274. The hero tracks are 509.8 and 586.2 px with a 20 px gap. Lower tracks are 760 and 340 px with a 16 px gap. |
| Converter | 24 px inset, 1 px perimeter and 24 px heading with 1.3 line height. Each amount is at least 84 px high with 12 px vertical and 16 px horizontal inset. Data uses 32 px Inter, tabular figures and 1.12 line height. Glyphs sit in 38 px circles. |
| Search | 640 px desktop visual width, native modal with input-first focus, typed result labels and highlighted selection. Preserve keyboard access and verify two-step Escape behavior if the query is populated. |
| Guided instrument | At the default desktop baseline, 794 × 413 frame and 792 × 324 drawing area. The adjacent 333 px theory region contains the contextual 293 px inspector. |
| Studio | Default original canvas 738 × 180. Timeline and canvas share the same width and left edge. Stage state and transport controls drive the visual readout. |
| Sandbox | Source instrument viewBox `0 0 820 410`. Maintain an accessible graph and keyboard selection, movement alternatives and non-color indicators for link roles. |
| Motion | Preserve explicit progress, transient packet states, replay, interruption and equivalent feedback with reduced motion. Use original durations where verified in matching states. |

Use the existing semantic tokens for shared surfaces and introduce component-level values only when they describe a real prototype role. The paired screenshot and computed style baselines are named per state. [Baseline measurements](../verification/p1x/baseline/measurements.json)

The reconstruction uses those shared values for the rail, content toolbar, dashboard tracks, converter focus, command search palette, guidance SVG geometry and workbench layouts. The fixed rail becomes an independent mobile drawer and the guided instrument can scroll within the canvas on narrow screens. The wide header keeps the current application's sign-out action. [Rendered measurements](../verification/p1x/reconstructed/shell-dashboard/measurements.json)
