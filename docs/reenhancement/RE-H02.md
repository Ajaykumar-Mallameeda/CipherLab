# RE-H02 authentication and protected route gate

Scope and file map. FastAPI core, auth and session middleware retain identity authority. Next proxy provides destination context to the existing protected layout. The login route, API client and sign-out controls handle recovery. Tests target production negative auth behavior, two-account progress isolation, callback errors, expired sessions and direct route continuity.
## Verification and release condition

**PASS WITH CONDITIONS.** F24 stays open for real Google OAuth in authorized staging. An isolated FastAPI process configured in production mode advertised no development provider. The production POST returned 404 with no session cookie, and the mounted sign-in page omitted the development action.

The Next proxy captures the requested internal path for the protected layout. The layout continues to validate the session with FastAPI. A bounded allowlist accepts dashboard, settings and workspace destinations, with queries preserved. The client and Google callback independently validate their return destinations. A stale API session routes to sign-in with a recoverable expired-session message. New sessions supersede the current cookie's previous server record. Sign-out revokes the server record. Development identities are refused by production session validation.

Authlib remains responsible for OpenID Connect discovery, state, nonce and token checks. The server requires verified email and subject. Google callback failures return a recoverable sign-in page. To verify Google later, configure the authorized project and consent screen, server-only client ID and secret, a high-entropy session secret, and the exact HTTPS public origin plus `/api/v1/auth/google/callback`. Use distinct staging and production databases and leave development login disabled. The existing environment example contains empty credential placeholders.

- Production build, type-check and frontend lint passed. Seven pre-existing Wise JS warnings remain. Vitest 44 passed. Ruff passed after import ordering correction.
- Eleven development Pytest tests passed, including expiry, rotation, progress and ownership on an isolated PostgreSQL database. Three isolated production Pytest checks passed. Eleven Playwright tests passed against compiled local routes. The two new browser tests previously failed against RE-H01.
- Login captures at 360/390/768/1024/1440 in both themes fit the viewport. Sampled axe reported no violations, with color contrast listed as incomplete. Keyboard Tab focused the brand link. Evidence is under `.cache/reh02-evidence` in the original checkout. No deployment or performance delta is claimed.
- [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect), [Google web-server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [Next proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) and [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) were consulted for protocol, destination and cookie behavior. No dependency or credential was added.

Rollback is a separate checkout of RE-H01 or a reviewed revert. No schema change is required.
