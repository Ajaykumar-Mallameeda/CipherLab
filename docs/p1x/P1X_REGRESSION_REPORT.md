# P1-X baseline regression report

These runs validate the pre-P1-X application from the existing P1-R working tree. They do not establish reconstruction parity.

| Command | Observed result |
|---|---|
| `docker compose -p cipherlab-p1x up -d --build --wait` | Passed. Production web/API images built, migration and seed completed, and web, API and PostgreSQL health checks passed. |
| `npm.cmd run test -w @cipherlab/web -- ui.test.tsx engine.test.ts rsa-reference.test.ts notebook.test.ts studio.test.tsx topology.test.ts` | 20 tests passed in six files. |
| `uv run --locked --project apps/api pytest apps/api/tests` with `RUN_DB_TESTS=1` and local development auth | 7 tests passed against the isolated PostgreSQL instance. Two existing `httpx` deprecation warnings. |
| `npm.cmd run e2e` with Chrome and localhost:3200 | 2 tests passed, covering database-backed learning progress and authentication gating. |
| `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run format:check` | Passed. |
| `uv run --locked --project apps/api ruff check apps/api` | Passed. |
| `npm.cmd audit --audit-level=high` | Completed and returned zero known vulnerabilities. |
| `node docs/verification/p1x/capture-baseline.mjs` | Produced 94 paired baseline screenshots, two journey recordings, two Notebook PDFs, computed-style measurements and dashboard axe results. The final run recorded zero harness errors. |
| `node docs/verification/p1x/render-baseline-review.mjs` | Generated contact sheets, recording frames and four unmasked baseline image differences. |
| `Get-FileHash -LiteralPath template-03-Wise-Unified.html` | Both checks match SHA-256 `83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7`; file size 313787 bytes. |

The baseline frontend suite was filtered. The reconstruction run below used the full existing test suite.

## Post-reconstruction

| Check | Observed result |
|---|---|
| Production Compose build and web readiness | Passed against the isolated local stack. |
| Full existing frontend suite | 42 passed in eight files. |
| PostgreSQL-backed API tests | 7 passed. The two existing dependency deprecation warnings remain. |
| Existing Chrome regressions | 2 passed, including protected-route sign-in and database-backed lesson progress. |
| Static verification | ESLint, TypeScript, Prettier and Ruff passed. The dependency scan returned zero known npm vulnerabilities. |
| Matched journey | 94 paired states with a clean harness run, including all 16 lesson scenes and nine Studio stages. |
| Focused Studio transport | Pause, resume, reset, reduced motion, Notebook save and Sandbox handoff passed. |
| Focused supporting workflows | Sandbox drag and keyboard placement, persisted topology completion, Notebook duplicate-safe import and restore, PKI verification dates, one progress request and local feedback during a curriculum API failure passed. |
| Accessibility | 33 automated scope-limited axe runs across 11 surfaces. The final sweep returned zero automatic violations and zero document overflow. Manual review flags remain. |

The build and test results establish regression and baseline interaction coverage. Complete visual, device, assistive-technology and resilience acceptance remains open. [Progress tracker](P1X_PROGRESS.md)
