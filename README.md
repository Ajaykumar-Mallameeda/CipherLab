# CipherLab

CipherLab P1 extends the verified P0 full-stack foundation with the Wise-inspired product shell, domain selection, computed RSA preview and two browser-interactive orientation scenes. The approved Wise HTML remains at the repository root. Full RSA and experiment migration remains P2.

## Quick start (Windows or Linux)

Install Node 24, npm, Python 3.11 or 3.12, uv, and Docker Desktop or Docker Engine with Compose. Start Docker. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` on PowerShell, `cp .env.example .env` on Linux). This enables the local development account. Run `docker compose up --build` and open http://localhost:3000. The migration service upgrades the schema and seeds the catalog before API startup. Sign in using the development button, open Cryptography, try a new plaintext, open Learning Paths and RSA orientation, inspect Alice and Bob, complete the orientation review, and reload to check persistence.

If port 3000 is occupied, set `WEB_PORT=3200` and `PUBLIC_ORIGIN=http://localhost:3200` in `.env`; set `PLAYWRIGHT_BASE_URL` to the same origin for browser tests. For native development, choose an unused API port and configure `API_INTERNAL_URL` accordingly before starting Next.

## Native development

Run `npm ci` and `uv sync --project apps/api --locked` from repository root. Start `docker compose up -d db`. In a separate shell change into `apps/api`, copy the root `.env` into that directory for native API configuration, then run `uv run alembic upgrade head`, `uv run python -m app.seed`, and `uv run uvicorn app.main:app --reload --no-access-log`. In the repository root run `npm run dev`. Next proxies `/api/v1` to localhost:8000. Use the same browser origin `http://localhost:3000` as configured.

## Commands

| Task | Command |
|---|---|
| Setup | `npm ci` and `uv sync --project apps/api --locked` |
| Develop | `npm run dev` and `uv run uvicorn app.main:app --reload` (from apps/api) |
| Lint | `npm run lint`, `uv run --project apps/api ruff check apps/api` |
| Type check | `npm run typecheck` |
| Test | `npm test`, `uv run --project apps/api pytest apps/api/tests` |
| Build | `npm run build` |
| Migrate | `docker compose run --rm migrate` or `uv run alembic upgrade head` from apps/api |
| Seed | `uv run python -m app.seed` from apps/api |
| E2E | `npx playwright install chromium`, `npm run e2e` with running stack |
| DB integration | set `RUN_DB_TESTS=1`, `DEV_AUTH=true`, run backend pytest against local migrated DB |

Development reset: run `npm run reset-development-database -- --confirm-delete-development-data` only after confirming this is the disposable local project database and all its data may be erased. The script checks the local Docker context and development environment. Recreate via `docker compose up --build`. Never use this command against staging or production.

## Google sign-in

Create an OAuth web application in Google Cloud for the approved project, configure consent screen and authorized redirect URI `http://localhost:3000/api/v1/auth/google/callback` for local testing. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, a randomly generated `SESSION_SECRET` of at least 32 characters and `PUBLIC_ORIGIN`. Production must use an explicitly registered HTTPS callback, `ENVIRONMENT=production` and `DEV_AUTH=false`. Restart API. Real provider verification requires owner-provided credentials; do not commit them. The API verifies OIDC using Authlib. OAuth tokens remain server-side and no refresh token is stored.

## Architecture

Read `docs/architecture/SYSTEM_ARCHITECTURE.md`, `docs/architecture/STACK_DECISION.md`, `docs/database/DATABASE_DESIGN.md`, `docs/api/API_CONTRACTS.md` and `docs/migration/WISE_PROTOTYPE_MIGRATION.md`. All planned sections are marked honestly. No physical execution or external security target is supported.

## Deployment foundation

Use separate staging and production deployments with TLS termination, private PostgreSQL, restricted ingress, environment-specific secrets, health probes, rate limiting and automated backups. Build web with the environment-specific `API_INTERNAL_URL`, deploy API privately, take and verify a backup, run Alembic upgrade, verify readiness and deploy web. Roll back application images only when schema compatible; otherwise restore a tested backup or apply an approved corrective migration. Options include managed container hosting with managed PostgreSQL or self-hosted containers on a VM; select based on budget and operations ownership. Record availability and backup/restore tests before public launch. No deployment is authorized in P0.

Before first shared release, require passing CI on protected main branch, at least one code review, approval of schema migrations and release version tags. Keep production credentials in the hosting secret store. Remote branch protection remains an owner-managed configuration. The local workflow has been exercised; remote GitHub Actions requires an authorized publication.
