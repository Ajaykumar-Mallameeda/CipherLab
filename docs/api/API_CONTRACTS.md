# REST API v1

FastAPI OpenAPI is authoritative. Generate `packages/contracts/openapi.json` and `api.ts` after schema changes. `/docs` is interactive API documentation on the backend.

| Method | Route after /api/v1 | Auth | Result |
|---|---|---|---|
| GET | /health/live, /health/ready | public | status; readiness checks DB |
| GET | /auth/options | public | available sign-in methods |
| POST | /auth/development | dev only, Origin | identity, session cookie |
| GET | /auth/google, /auth/google/callback | configured OIDC | redirect / session |
| GET | /auth/me | session | identity |
| POST | /auth/logout | Origin | 204 |
| GET | /domains, /domains/{slug} | session | domain registry |
| GET | /domains/{slug}/categories | session | category list |
| GET | /modules?domain=slug, /modules/{slug} | session | module metadata |
| GET | /modules/{slug}/lessons | session | lesson metadata |
| GET | /progress | session | current user's progress |
| PUT | /progress/{lesson_id} | session + Origin | `{status: "started"|"reviewed"}` updates own record |

Errors contain `detail` and `request_id`, appropriate HTTP status, and X-Request-ID header. Decimal strings carry arbitrary cryptographic integers. Never coerce them to JS Number. Progress is self-reported, ungraded. Future routes `/experiments`, `/runs`, `/runs/{id}/events`, `/challenges`, `/notebook`, `/devices` and `/physical-runs` are planned; no placeholder API exposes fake successes.
