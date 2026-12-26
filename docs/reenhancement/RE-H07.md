# RE-H07 hybrid visualization architecture and technical spike

Scope and test map. Scene descriptors and semantic events live in scene-model.ts and consume a single rsaExperiment result. VisualTeachingWorkspace owns the event cursor, draft, caption and common transport. MathematicsProof renders linked operands, the lazy SpatialProof renders geometry and inspects actors, and TeachingCanvas is the labelled fallback. The query `hybrid=1` enables only Roles and Modulus. E2E coverage targets scope, cursor, inputs, directions, unavailable WebGL and context loss. Unit vectors cover the semantic events independently.

## Implementation and evidence

**PASS WITH CONDITIONS.** The production default remains the isometric Teaching diagram. Add `?hybrid=1` to the Roles (`start`) or Modulus (`modulus`) direct lesson URL to opt into the proof. All other scene IDs ignore the flag. The renderer-independent descriptors cover the 16 existing IDs, while only two descriptors have enabled proof implementations. Both renderer modes and the textual caption share a single event cursor and the same exact shared RSA computation. The role proof includes the original participant identities as volumetric, labelled actors. Relay, Eve and CA are available for inspection without inventing communication that the event has not emitted. The mathematical proof exposes linked parameters, active inputs, symbolic equations, exact results and a reversible trace. No new storage format or server schema.

The local test initially failed because the proof mode did not exist. The four focused Playwright tests subsequently passed, including modulus 47 × 59 = 2773, mode switching and back-step, forced unavailable WebGL, real WebGL context loss, actual camera/actor interaction, scope guard and no React hydration errors. A profile had exposed repeated hydration errors from client-only narration capability detection and pane overlap. Both were fixed and the profile reran without page errors or overlapping panes. The proof preserves the event index across switching. Packet interpolation is render-local within an event; switching views during a moving packet may start its visual representation over, while the event and calculation remain unchanged.

### Renderer selection

Three.js 0.188.0 (MIT) and matching @types/three 0.188.0 (MIT) were installed from the existing official npm cache using exact pins and the lockfile. Runtime is a lazy module, uses WebGL2 with DPR capped at 1.5, renders on changes, and only schedules RAF while a directed packet interpolates. Context-loss and initialization errors route to the isometric alternative. Geometries, materials, observer and renderer are disposed on unmount. R3F 9.8.2 and Drei 10.7.9 cached registry metadata showed React 19 compatibility and MIT licensing. Their additional React renderer/helper layers were unnecessary for this small proof and were not installed or benchmarked. Native HTML/SVG suffices for the calculation trace. D3, Motion and GSAP were evaluated through official docs and were not installed; existing CSS and the common timer fulfil the limited requirements. No external design assets.

Sources reviewed: [Three WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [responsive design](https://threejs.org/manual/pages/responsive.html), [resource disposal](https://threejs.org/manual/pages/how-to-dispose-of-objects.html), [R3F v9](https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide), [Drei](https://github.com/pmndrs/drei), [D3](https://d3js.org/what-is-d3), [Motion](https://motion.dev/docs/react-use-reduced-motion), [GSAP context](https://gsap.com/docs/v3/GSAP/gsap.context%28%29/).

### Actual production profile

Local Edge 159.0.4402.78, WebGL2 ANGLE Intel UHD Graphics (Direct3D11). Same-build no-cache comparisons between the unflagged Roles route and opt-in Roles proof: JS requests 13 to 15, encoded JS 213621 to 354505 bytes (+140884), transfer bytes 217521 to 359005 (+141484), sampled heap 9113468 to 15517212 bytes. Navigation samples 271.1 ms and 186.4 ms respectively. These single lab observations do not establish a startup improvement or field metrics.

| Sample | Median frame interval | p95 | Maximum |
|---|---:|---:|---:|
| Normal, 214 frames | 8.3 ms | 9.0 ms | 33.3 ms |
| 4× CPU, 217 frames | 8.3 ms | 9.1 ms | 9.8 ms |

Twenty replay/mount/unmount cycles retained the caption; forced-GC JS heap samples were 8327532 and 8353948 bytes (+26416), pending animation callbacks were zero at idle. No page errors or failed application responses were observed; one browser resource 404 console warning remained. Full profile `.cache/reh07-evidence/profile.json` includes all measurements. This is a limited local GPU/CPU sample, not a field benchmark. Scene adoption must be measured individually.

Twenty responsive viewport/theme observations for Roles and Modulus at 360/390/768/1024/1440 passed document and caption width checks. Hybrid pane bounds at 1440: stage right 660, spatial pane right 672, math pane left 672, no overlap. Emulated mobile touch changed camera projection and advanced the event at 360 without overflow. Sampled axe saw zero violations for Roles and Modulus, with manual contrast/SVG aria checks incomplete. Sampled contrast ratios: spatial labels 16.21:1, math light 19.23:1 and dark 14.40:1, error 8.52:1 and 9.57:1, inactive SVG text 8.72:1, focus 10.01:1 and 12.13:1. Real touch devices and screen readers remain unverified. Captures `.cache/reh07-evidence`; the unflagged Roles screenshot and RE-H00/RE-H06 captures serve as before references.

45 Vitest tests, production build, typecheck and lint (seven inherited Wise warnings) passed. Rollback via reviewed revert or separate RE-H06 checkout. The renderer remains opt-in pending the owner's renderer review and future individually authorized scene packages.

Final mounted serial campaign gate on the fresh production build: 20 Playwright tests passed, one optional component-preview test skipped because the production preview is disabled. Independent RSA fixtures both passed. The baseline tag still peels to `112694568364f8584d0470aaeb6e0df8b9241cbb`, and the original Wise file SHA-256 remains `83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7`. The proof is ready for renderer review; the scene redesign phase is outside this checkpoint.
