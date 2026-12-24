# P1-X motion baseline

The recording uses real Playwright browser video with the same Chrome version and a 1440 × 900 recording canvas for both applications. Viewport changes during the run affect how much of that canvas is occupied. [Original journey](../verification/p1x/baseline/motion/original-journey.webm) and [current journey](../verification/p1x/baseline/motion/current-journey.webm)

| Interaction | Present evidence | Remaining comparison |
|---|---|---|
| Navigation and search | Opening, entering a query, pressing Escape and returning to the dashboard | Focus and scroll restoration across route changes during playback. |
| Guided operations | Before/after captures with real computed outcomes | Isolate start, intermediate and end frames for actor, key and ciphertext states. |
| Studio | Numbered stages, replay onset and paused state captured on each side | Record monotonic per-stage timing, speed changes, inter-stage delays and resumed playback. |
| Sandbox | Pointer and keyboard editing, zoom, playback onset, pause and cancel | Sample packet position and actual frame intervals, test route departure and repeated replay. |
| Teach and reduced motion | Teach rendering and selected instrument sizes. Studio Stage 7 was captured in normal and reduced motion on both sides. | Extend preference coverage across the remaining transitions and verify equivalent feedback. |

The prototype uses a `packet-cross` keyframe for a transmission effect and retains explicit playback controls. Treat key and packet motion as state feedback. Use a real event to drive the moving representation and retain a readable static payload when reduced motion removes the travel path. No animation library or product motion change was introduced.

At the same Stage 7 transmission, the prototype animated the payload with `packet-cross` under normal motion and rendered a readable static payload under reduced motion. No running animation was observed for the current normal-motion capture. The current reduced-motion sample observed background and foreground control transitions. Across four 800 ms observation windows, median requestAnimationFrame intervals were 8.30 ms and nearest-rank p95 intervals were 8.50 ms. These are frame callback intervals in headless Chrome, rather than observed physical display refresh or compositor delivery. [Stage 7 frame samples](../verification/p1x/baseline/motion/studio-frame-samples.json)

## Reconstruction

The Studio packet now moves right at transmission using the original 650 ms ease-out envelope, scaled by playback speed. The layout keeps Alice and Bob anchored. Playwright verified pause, resume, reset and a static payload with reduced motion. A fresh delegated motion reviewer inspected the normal and reduced-motion frames and gave a ship disposition for the captured Studio transmission at 1440 × 900. The reviewer sampled action-label contrast of about 2.7:1 at normal-motion onset, 6.9:1 mid-transition, and 12.7:1 settled. The original had a comparable onset fade. The stage label outside the animation remains readable.

The guided instrument uses source-derived 1050 ms geometry and draws only verified values from each completed operation. The browser owns the bounded SVG animations. Changing scenes removes their packet nodes, replay restarts the current operation, and reduced motion leaves the diagram and values visible. The narrow Studio review does not establish device smoothness, lesson-wide motion parity, or mobile playback quality.

[Studio frames and review evidence](../verification/p1x/reconstructed/journey/motion/)
