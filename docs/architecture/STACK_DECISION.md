# Technology decision

Scores 1–5 are engineering judgments; weighted total is out of 500.

| Criterion | Weight | A Next full stack | B Next + FastAPI | C Vite + FastAPI |
|---|---:|---:|---:|---:|
| Rapid delivery | 12 | 5 | 4 | 4 |
| Maintainability | 14 | 4 | 5 | 4 |
| Mathematical correctness | 12 | 4 | 5 | 5 |
| Interactive rendering and animation | 10 | 5 | 5 | 5 |
| Persistence and auth | 12 | 4 | 5 | 4 |
| Hardware and realtime extensibility | 12 | 3 | 5 | 5 |
| Offline virtual learning | 6 | 4 | 4 | 5 |
| Domain extensibility | 8 | 4 | 5 | 4 |
| Testing | 6 | 4 | 5 | 5 |
| Deployment cost and complexity | 5 | 5 | 3 | 4 |
| Familiarity (provisional) | 3 | 4 | 4 | 4 |
| Weighted total | 100 | 415 | 469 | 446 |

Select B. Next supplies routing and server rendering, while FastAPI owns API, identity, PostgreSQL persistence and future Python device/algorithm integration. Browser BigInt and SVG remain independent of server rendering. Vite is attractive for offline SPA simplicity; Next supplies the preferred routing and server shell. Two deployable processes increase operational complexity. PostgreSQL supports relational constraints and JSONB. SQLAlchemy 2 and psycopg 3 provide explicit transactions; Alembic version-controls schema. Use npm workspaces and uv locks, React strict TypeScript, Tailwind semantic CSS, Vitest, Pytest and Playwright. Install advanced graph/state/animation libraries when migration requires them.

Official compatibility references: [Next installation](https://nextjs.org/docs/pages/getting-started/installation), [Next 16 upgrade](https://nextjs.org/docs/app/guides/upgrading/version-16), [SQLAlchemy PostgreSQL](https://docs.sqlalchemy.org/en/20/dialects/postgresql.html), [Compose health dependencies](https://docs.docker.com/compose/how-tos/startup-order). Installed Node 24.22.1, Python 3.11.9, npm 11.6.1, uv 0.11.18, Docker 29.9.2 and Compose 5.6.1. Dependency manifests and generated lockfiles are authoritative for precise resolved versions.
