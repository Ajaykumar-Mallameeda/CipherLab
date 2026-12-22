# CipherLab P1 — Wise interface migration completion report

**Date:** 22 December 2026

**Local baseline:** `6a29e8e`

**Status:** PASS WITH CONDITIONS — local technical verification passed; owner visual acceptance pending.

## Scope delivered

- Original Wise artifact verified at 313787 bytes with the required SHA-256. Actual Chrome reference screens and the pre-migration P0 application captured before changes.
- Entry and login reconstructed with the original large typography and split composition. Google sign-in integration retains the backend configuration and is explicitly pending credentials. Development sign-in uses the existing backend.
- Product domain dashboard consumes the six provisional backend registry entries. Cryptography is available; others are planned.
- Domain-scoped graphical navigation, a compact preference, mobile drawer, contextual header, search dialog and local light/dark preference.
- Cryptography dashboard reconstructed around the original two-column introduction and RSA converter, recommendation list, actual progress and hardware availability.
- RSA reference preview computes using BigInt and the existing modular exponentiation algorithm, deriving the fixed educational key values and recalculating outputs when plaintext changes. Valid range 0–3232; invalid input clears output.
- Orientation scenes retain the original titles, explanations, sequence and Alice/Bob role inspection. The 16-scene registry preserves source order; remaining 14 scenes are disabled and identified as pending. The educational canvas and inspector use original dark-grid design principles, keyboard-selectable actor targets and responsive columns.
- Two distinct orientation lesson records are seeded idempotently. Reviews are persisted through the existing authenticated user-owned progress endpoint after both actors are inspected. The P0 metadata record is retained. No graded mathematical accomplishment is claimed.
- Explicit pending layout regions for Experiment Studio, Playground, Sandbox, Notebook and Challenges. No simulated experiment execution is exposed in P1. Documentation, three orientation glossary terms and hardware availability are provided.

## Architecture

No new dependencies or schema changes. Next.js, FastAPI, PostgreSQL and the generated OpenAPI contract are preserved. The RSA calculation is reusable from `packages/crypto-education`; `RsaPreview` presents only its output. The catalog extension adds `start` and `actors` lesson rows using the existing seed and entities. Current user-owned progress semantics remain ungraded review.

## Verification

The visual source audit and migration map are separate documents. Browser screenshots are under `docs/verification/p1`; capture scripts are `scripts/audit-reference.mjs` and `scripts/audit-p1.mjs`.

| Check | Actual result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run format:check` | PASS |
| `npm test` | 17 passed, including RSA boundary vectors and interactive invalid-input handling |
| `uv run --project apps/api pytest apps/api/tests` with `RUN_DB_TESTS=1`, `DEV_AUTH=true` | 6 passed, two existing deprecation warnings |
| `uv run --project apps/api ruff check apps/api` | PASS |
| `docker compose exec api uv run alembic check` | No new upgrade operations |
| `docker compose up -d --build --wait` | Production build passed, migration/seed exited successfully, three services healthy |
| `node scripts/audit-p1.mjs` | Real Chrome captures, seven representative viewport sizes with no horizontal overflow across captured views after fixing entry/login overflow |
| `npm run e2e` using localhost:3200 and Chrome | 2/2 passed, including expanded two-scene persistence, collapse, search/Escape, dark theme, direct URL, browser navigation history, mobile drawer, logout, revoked session and protected route |
| `Get-FileHash template-03-Wise-Unified.html` | Exact baseline SHA-256 |
| Impeccable detector | Zero primary findings; one intentional canvas grid advisory |
| Dependency checks | No dependency changes; P0 dependency checks remain applicable |

Initial browser attempts identified an accessible navigation label mismatch, native search-input Escape behavior, a drawer positioning issue and narrow entry/login overflow. The relevant implementations were corrected and retested. The installed Next.js routing, `usePathname` and `useRouter` guides were consulted. The local stack remains at http://localhost:3200.

## Design findings

Impeccable static detection returned zero primary findings and one advisory, `codex-grid-background` on the educational channel canvas. This is an intentional scientific grid corresponding to the original dark instrument and the detector's canvas exception. No ignore was added. Existing configuration contains only the narrow Inter value exception, with empty rule and file ignore lists. Unslop visual checklist was applied manually against the rendered original, P0 and P1 screens. Strong 800–850 weight hero type, Inter, rounded controls and neutral green follow the selected original. Corrections included the duplicate header, overly tall orientation controls, collapsed-navigation visibility, preview glyph and search keyboard behavior.

## Remaining scope and limitations

- Final owner design acceptance awaits review. Visual comparisons document the new authentication and domain selection requirements and the additional orientation review control.
- Full remaining RSA/PKI scenes, mathematical engine, execution/trace, Playground, Sandbox, challenge and notebook functionality are P2. Advanced illustrations and educational motion are P3.
- External Google provider validation, remote CI and physical integration remain pending from P0. No external production deployment was performed.
- Full independent WCAG audit and physical-device testing are pending; local browser testing of focus, keyboard search, dialog, labels, responsive overflow and theme is available.
- The course registry exposes two ungraded orientation reviews. The next phase needs operation-specific persistence and graded assessments; P1 does not imply mathematical mastery. The first navigation entry for an RSA module opens the existing orientation route.

## Acceptance and handoff

The technical vertical slice is ready for owner review. P1 preserves the original visual artifact, source layout philosophy, semantic light and dark colors, backend contract, and actual progress records. Evidence covers the entry, product domain selection, navigation, dashboard, two scenes, mathematical inspector, dark theme, mobile navigation and pending experiment layouts. Remaining layout differences include the new authenticated header and domain context, larger actor labels, additional review control and mobile stacking. Owner design acceptance and complete independent accessibility validation are pending. P2 remains unauthorized until the owner reviews the local application and supplies the next phase brief.
