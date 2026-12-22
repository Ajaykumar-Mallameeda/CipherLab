# CipherLab P0 architecture completion report

**Date:** 22 December 2026

**Phase:** Engineering foundation

**Status:** PASS WITH CONDITIONS — 10/10 P0 milestones and required local vertical slice verified. The development authentication path is verified; external Google OAuth credentials and remote CI execution are pending.

## 1. Executive summary

P0 establishes an independently runnable, database-backed full-stack foundation. The development vertical slice has run through the real Next.js UI, FastAPI endpoints and PostgreSQL records. The approved Wise Unified prototype is preserved byte-for-byte, SHA-256 `83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7`. All full curriculum and hardware integration work remains future phase scope.

## 2. Stack and decisions

Weighted architecture evaluation selects Next.js + FastAPI + PostgreSQL (469/500), ahead of Next full stack (415/500) and Vite + FastAPI (446/500). The modular monolith separates authentication, catalog, persistence, execution and contracts while allowing browser-side educational mathematical computation. Eight ADRs and the architecture, threat model, hardware and database documents are under `docs/`.

| Component | Resolved version |
|---|---|
| Node / npm | 24.22.1 / 11.6.1 (host) |
| Next / React / TypeScript | 16.5.3 / 19.3.1 / 5.9.3 |
| Tailwind / Zod | 4.3.5 / 4.6.7 |
| Vitest / Playwright | 4.1.12 / 1.66.1 |
| FastAPI / Uvicorn | 0.168.4 / 0.58.0 |
| Python / uv | 3.12.13 project environment, 3.11 container / 0.11.18 |
| PostgreSQL / SQLAlchemy / psycopg | 17 / 2.0.59 / 3.3.10 |
| Alembic / Pydantic / Authlib | 1.20.1 / 2.14.4 / 1.10.0 |
| Pytest / Ruff | 9.2.0 / 0.17.8 |

Exact transitive versions are locked in `package-lock.json` and `apps/api/uv.lock`. No extra connector/plugin was installed. Node and Python dependencies were resolved using official registries and checked by npm audit and pip-audit. The Next ESLint configuration resolves ESLint 9.39.5, which npm marks deprecated. The current React and import lint plugins declare peer compatibility through ESLint 9 only; the pinned dev-tool combination passes lint but needs a future coordinated update. Starlette and Authlib emit `httpx` migration deprecation warnings; functional tests passed with the locked versions.

## 3. Repository and architecture

- `apps/web` Next App Router, protected server layout, login, domain dashboard, contextual workspace routes, metadata view, Wise design system and shared API client.
- `apps/api` versioned FastAPI routing, identity, configuration, SQLAlchemy persistence, seed, Alembic migrations and tests.
- `packages/contracts` generated OpenAPI and TypeScript types, execution and educational content contracts; `packages/crypto-education`, `simulation-core`, `visualization`, `design-system` contain scoped reusable foundations.
- `infrastructure/docker`, `compose.yaml`, `.github/workflows/ci.yml`, `scripts` contain local and deployment tooling.
- `docs` records product requirements, technology selection, migration inventory including 16 scenes, architecture, ADRs and security.
- Root prototype and historical project sources remain in their existing locations. The root HTML is the migration reference, avoiding a duplicate source of truth.

## 4. Database and API

Eight implemented tables: users, external identities, sessions, domains, categories, modules, lessons and lesson progress. UUID relationships, scoped uniqueness, UTC timestamps, check constraints, restrictive content deletion and user-owned progress are in migration `0001`. PostgreSQL 17 started, migration and seed executed, and `alembic check` detected no drift. The domain registry contains six provisional entries, three Cryptography categories, RSA metadata for 16 source scenes, and an RSA orientation metadata lesson. The progress record is ungraded and persists with a scoped atomic upsert.

Implemented endpoints include health live/ready, auth options/development/google/callback/me/logout, domain list/detail/categories, module list/detail/lessons and progress GET/PUT. OpenAPI exports are generated from the actual backend. Future experiment/challenge/notebook/device routes are documented and deliberately absent until implementation.

## 5. Authentication and security

Backend-owned opaque random sessions with hashed tokens, eight-hour expiry, HttpOnly, SameSite, production Secure, Origin checking for mutations, logout revocation and role constraints. Next verifies protected route sessions through the API. Google OIDC foundation uses Authlib and configured fixed redirect, discovery, state/nonce and verified claims. Real Google credentials are missing; external sign-in is unverified. Development account is explicitly enabled only in development/test mode and production rejects unsafe setup.

Security tests cover unauthorized reads, CSRF, production config rejection, ownership isolation, forged user ID rejection and database status constraints. npm audit and pip-audit reported zero known vulnerabilities at verification time. The threat model identifies remaining deployment hardening: ingress rate limits, CSP, TLS, session maintenance, backup policy and future device authorization. The virtual adapter accepts bounded decimal strings, and physical execution is explicitly unavailable.

## 6. Development and infrastructure

Run `npm run setup`, copy `.env.example` to `.env`, and `docker compose up --build`. If port 3000 is unavailable use `WEB_PORT=3200`, `PUBLIC_ORIGIN=http://localhost:3200`. For native startup see `README.md`. Docker was installed but initially offline; Docker Desktop was started, PostgreSQL pulled, both backend and frontend images built and Compose services started. CI workflow includes lockfile installs, format/lint, types, unit tests, migrations, integration, browser flow, builds and dependency scans. GitHub Actions remote execution awaits a future authorized push. No external deployment in P0.

## 7. Verification evidence

| Check | Observed result |
|---|---|
| SHA-256 baseline | Matches original hash |
| Next type check | PASS |
| ESLint | PASS |
| Prettier | PASS on final format run |
| Vitest | 5 passed (math adapter, validation, component and API errors) |
| Pytest against PostgreSQL | 6 passed, 2 dependency deprecation warnings |
| Alembic upgrade, seed, schema drift | PASS; no new upgrade operations; fresh disposable DB upgrade → downgrade → re-upgrade → seed → drift check passed |
| PostgreSQL | Healthy in Compose |
| npm audit / pip-audit | No known vulnerabilities |
| Next production build | PASS, native and Linux container |
| Docker Compose configuration / image build | PASS |
| Native Playwright | 2 passed after resolving port and artifact interference |
| Compose Playwright | PASS, 2/2 (final run 6.1s); started → reviewed, reload persists, mobile no horizontal overflow, logout and protected route redirect |
| Final Docker health | web, api, db healthy; migration service exited successfully |
| Backend lint/format | Ruff check passed, formatting clean |
| Google sign-in | NOT RUN, real credentials required |
| Physical hardware | Out of scope, unavailable by design |
| External CI / deployment | NOT RUN, no push or launch authorized |

Initial browser attempts failed because port 8000 was already occupied by another process. Alternate native API 8093 and web 3100 recovered the integration without stopping unrelated processes. A subsequent test run collided with concurrent bundled-browser installation and test output directories; sequential execution passed. Compose runs its internal API at 8000 and publishes the web on host port 3200. Actual final Playwright screenshots are preserved under `docs/verification/p0/`. Both were visually inspected. The initial 3000/8000 conflicts are addressed by the documented alternate port environment variables. Local `.env` was created from the example for port 3200 and is ignored by Git.

Commands executed include `npm run contracts`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `uv run --project apps/api ruff check apps/api scripts/export-openapi.py`, `uv run --project apps/api pytest apps/api/tests` with `DEV_AUTH=true` and `RUN_DB_TESTS=1`, `uv run alembic upgrade head`, `uv run python -m app.seed`, `uv run alembic check`, `npm audit --audit-level=high`, `uv run --project apps/api pip-audit`, `npm run build`, `docker compose config --quiet`, `docker compose up -d --build --wait` and `npm run e2e` with `PLAYWRIGHT_BASE_URL=http://localhost:3200`. The fresh disposable migration test also executed `alembic downgrade base` before re-upgrade. Local Git baseline checkpoint `c5bf5da` records the original prototype and guidelines; implementation checkpoint `11160ad` records the verified foundation, both dependency lockfiles and screenshots. The committed HTML blob matches the original SHA-256. Unrelated meeting transcripts and supporting source/reference files remain present and untracked as before; no push was performed.

## 8. Pending decisions and migration roadmap

P1 may start after owner review. The Wise migration map establishes source-to-target boundaries and scene order. P1 should reconstruct approved UI components and navigation; P2 handles complete RSA/PKI mathematical parity, Studio, Playground, Sandbox, challenges, notebook, search, glossary and persistence; later phases improve character illustrations and motion, deliver approved curriculum modules and evaluate authorized physical integration. Unconfirmed domain labels, syllabus, Google credentials, hardware specifications and deployment ownership remain pending.

P0 is deliberately limited to the engineering slice. Browser computation remains local; authoritative assessments and physical executions require future server validation. Remaining production rollout requires security hardening and external environment verification. The local application is running at http://localhost:3200 and the owner can demonstrate database persistence using the development account. Ready for P1 architecture review subject to the documented conditions. Stop at P0.
