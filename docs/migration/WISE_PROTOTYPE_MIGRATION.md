# Wise migration inventory

Authoritative source is the root `template-03-Wise-Unified.html` (313787 bytes, SHA-256 `83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7`). Keep this file unchanged. Earlier templates, porting guide, browser checks and sandbox sources under `Templates and sources` provide supporting evidence.

| Source | Target | Classification |
|---|---|---|
| Entry, home, unified navigation, module tree | Next app public, dashboard, contextual workspace routes | Reconstruct UI |
| `ToyRSA.integer`, `isPrime`, `primes`, `bits`, `generate` | crypto-education input and prime operations | TypeScript migration; preserve BigInt and validation |
| `euclid`, `inverse`, `exponent`, `makeKey`, `power`, `encrypt`, decrypt | crypto-education math and traces | Direct reusable algorithm; reference vectors and TS migration |
| `scenes`, `go`, `runOperation`, `invalidate`, `renderQuiz`, `renderSummary` | Versioned lessons and scene renderer | Content migration, React state, backend progress; graded quiz server validation |
| `diagram`, `tile`, `channel`, `mathDiagram`, `trustDiagram`, `svgIcon` | Visualization components | Reconstruct SVG with accessible labels, larger panels and characters |
| `playMotion`, `stopMotion`, `motionButtons` | Event consumer with reduced motion | Architecture improvement, cleanup and replay parity |
| `calculate`, `prepare`, `jump`, `play`, `trace`, `renderEvents` | Studio execution and inspector | Separate computation from presentation |
| Studio and Playground scenarios: normal, invalid primes/exponent, range, substitution, tampering, observer | Experiment definitions, deterministic comparisons and event log | Migrate TS; later persisted runs |
| `VirtualLab.types`, `add`, `connect`, `remove`, `route`, `preset` | simulation-core topology | TS migration; validate participants Alice/Bob, Relay, Eve observer, CA; 14-node cap, directed edges and observation edges |
| `VirtualLab.prepare`, events, `Sandbox.start`, `tick`, `drawPacket`, `cancel`, `complete` | Virtual adapter and event visualization | Architecture improvement; preserve ordering, cancellation, pause/resume, zoom, drag and route discovery |
| `certificate`, `verifyChain`, `verifyPKI` | PKI demonstrations | Migrate illustrative policy checks and Web Crypto ECDSA verification separately; no production trust claims |
| `renderChallenges`, `assess`, guided challenge panel | Challenges | Reconstruct, later server-validated attempts |
| `snapshot`, `restoreTopology`, `validateRecord`, `saveExperiment`, `report`, `renderBook` | Notebook | Backend ownership and schema-versioned records; restore, edit, filter, print |
| `commandEntries`, `renderSearch`, `openSearch`, glossary, presets | Search and resources | Reconstruct keyboard dialog and registry |
| `theme`, `teachToggle`, compact navigation, recent routes | Preferences and transient display state | Local React/browser preferences |
| `persist`, `storageKey=cipherlab-wise-unified-v1` | Versioned drafts and server progress | Explicit opt-in import with validation, no automatic trust of legacy scores |
| Physical adapter placeholder | Physical execution adapter | Deferred until real specifications |

## Scene migration sequence

| ID | Scene | Registered operation |
|---|---|---|
| start | Two keys, two roles | orientation |
| actors | Meet Alice and Bob | orientation |
| primes | Choose two primes | validate-primes |
| modulus | Calculate modulus | modulus |
| totient | Calculate Euler's totient | totient |
| exponent | Choose public exponent | validate-exponent |
| inverse | Derive private exponent | inverse |
| keys | Assemble key pair | keygen |
| share | Share Bob's public key | share |
| encrypt | Encrypt message | encrypt |
| send | Send ciphertext | transmit |
| decrypt | Decrypt and verify | decrypt |
| authority | Request certificate | issue-demo-certificate |
| trust | Verify certificate trust | verify-demo-certificate |
| assessment | Test understanding | assessment |
| summary | Review results | summary |

## Visual and accessibility audit

The prototype embeds Inter and JetBrains Mono under OFL. Light paper #fff, soft surface #e8ebe6, border #c9cec4, ink #0e0f0c and body text #454745. Dark paper #1b221b, background #121812, surface #273127, border #465346, ink #edf3e9 and body #bdc9b8. The workspace uses left navigation, central visualization and right inspector, rounded panels, green accent, status colors, SVG node glyphs and animation paths. Unified navigation collapses below 900px; Studio comparison and sandbox stack below 650px. Other source breakpoints include 1280, 1200, 1190, 1050, 1020, 1010, 850 and 600px, plus height-specific layouts at 800px. Print styles isolate notebook reports. Existing accessibility includes labels, native dialogs, keyboard search options, aria-current, live status and reduced-motion media queries. Preserve focus management, contrast, text scaling and non-animation equivalent.

P1 regression gates: all 16 scenes, invalid and equal primes, message bounds, modular inverse, repeated squaring, round trips, certificate outcomes, topology route/no-route and edge validation, observer visibility, playback cancellation, preset/record restore, local drafts, keyboard navigation and mobile/teach/print layouts. Compare the original browser verification scripts in `Templates and sources/cipherlab-v2-screenshots/verification` and sandbox validation. P0 does not execute the migrated curriculum.

### Detailed migration obligations

- `workspace` identifies home, lab, studio, playground, sandbox, challenges and notebook. `modules` identifies RSA and PKI trust; resource entries include glossary, documentation, hardware and settings. Map former `home` to Cryptography workspace dashboard and former `lab` to the RSA lesson route. Keep search scoped to available domain content.
- Security Playground has ten named scenarios: normal, equal, exponent, range, observer, tamper, substituted, expired, untrusted and edited. Preserve actual baseline differences, validity policy and signature checks. Studio presets include standard, small-prime, alternate-key and invalid-prime calculations. Sandbox presets cover direct, relay and observer communication plus key generation, exchange, plaintext comparison and certificate trust.
- Practical challenge identifiers `keys`, `recover`, `trust`, `modified` calculate answers using ToyRSA; Sandbox has additional topology challenges. Preserve hint, attempts, solution and completion separately. Guided assessment state is distinct from practical checks.
- `persist()` saves theme, compact navigation, lesson draft/index/completed scenes/answers, studio and playground draft/scenario, topology snapshot, origin snapshot, recent routes, notebook, practical challenge state and Sandbox completed challenges. Existing version 1 wraps local storage with a session-only fallback; distinguish local draft import from authoritative records.
- SVG symbols include brand, arrow, back, chevron, replay, pause, play, monitor, person, key, lock, message, certificate, calculator and book. In P1 rebuild original actor illustrations, path animation and inspector affordances, preserving their semantic labels. Inter and JetBrains Mono font assets are preserved with OFL licenses. Accent #9fe870, primary neutral #c5edab, primary pale #e2f6d5, deep green #163300 and light focus #054d28 are extracted tokens.
