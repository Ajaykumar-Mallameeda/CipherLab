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

The frontend suite was filtered. Full-suite, post-reconstruction, and complete cross-workspace performance and accessibility acceptance checks remain open. [Progress tracker](P1X_PROGRESS.md)
