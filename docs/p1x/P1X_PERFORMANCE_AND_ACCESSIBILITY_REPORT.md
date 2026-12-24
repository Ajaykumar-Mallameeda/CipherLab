# P1-X performance and accessibility baseline

Measurements are from the pre-reconstruction application and immutable prototype running in headless Chrome on the local Windows machine. Video capture was enabled for both sessions. Dashboard tests alternate plaintext 1 and 65 and observe the expected DOM output. The raw measurements retain ten samples for each implementation and identify the viewport and browser. [Measurement data](../verification/p1x/baseline/measurements.json)

Use nearest-rank p95 and report the median of the two central observations for ten samples. The samples include Playwright call overhead. The Chrome DevTools trace additionally records rendering activity for ten current application edits. The trace lacks script attribution for startup, React profiler data, whole-route hydration and memory measurements. [Chrome trace](../verification/p1x/baseline/motion/current-dashboard-devtools.json)

The axe dashboard checks cover selected WCAG A, AA, 2.1 AA and 2.2 AA automated rules. The captured dashboard showed zero violations in both implementations. The keyboard check compared opening global search and pressing Escape with a populated query. The original clears the query on the first Escape, while the current portal closes. Both applications were exercised at seven dashboard viewport sizes. Inspect the mobile shell and experiment controls in the contact sheets. [Original axe output](../verification/p1x/baseline/original/dashboard-axe.json) · [Current axe output](../verification/p1x/baseline/current/dashboard-axe.json)

Remaining acceptance work includes matched cold/warm navigation samples, input-to-paint timing, frame and long-task profiling for experiments, repeated-run stability, manual focus order, visual contrast, accessible SVG descriptions, reduced-motion alternatives and touch/keyboard topology editing. No WCAG conformance rating is assigned.

## Reconstruction results

The layout and dashboard now share one account-scoped progress fetch. The focused test counted one request and verified that the converter remained available with the curriculum category endpoint interrupted.

The [navigation profile](../verification/p1x/reconstructed/performance/navigation.json) records ten cold-context and ten warm-tab samples per implementation. The measurement uses the same headless Chrome, viewport, and local machine. Its browser-side readiness mark requires a visible converter, loaded fonts, and two animation-frame callbacks. Browser Navigation Timing and DevTools counters are also retained.

| Dashboard readiness | Original median / p95 | Reconstructed median / p95 |
|---|---:|---:|
| Cold browser context | 145.0 / 267.6 ms | 200.5 / 486.0 ms |
| Warm tab | 71.7 / 125.9 ms | 72.7 / 384.1 ms |

The reconstructed test includes the authenticated route and same-origin API requests. A warm runner-side p95 of 879.5 ms exceeded the corresponding browser-side p95 of 384.1 ms, so runner waiting contributes to the recorded tail. The browser measurement still shows higher variance in the reconstructed route. Startup, long-run memory, React render counts, compositor frame drops and input-to-physical-display latency remain open.

The final [axe sweep](../verification/p1x/reconstructed/accessibility/axe.json) ran 33 checks across 11 surfaces and three viewport/theme combinations. It returned zero automated violations and zero horizontal document overflow. This includes the narrow guided lesson after constraining the scrollable diagram to its grid column, and the assessment after fixing surface contrast. Twenty-two automated findings were marked for manual review. Keyboard focus restoration, compact state, SVG node selection and movement, and normal/reduced Studio transport were exercised separately. Physical touch and assistive-technology behavior remain outside the verified coverage.
