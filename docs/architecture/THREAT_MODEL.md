# Threat model

Assets are accounts, session tokens, learner records, curriculum integrity, future experiment results and device access. Browser, reverse proxy, API, database, Google OIDC and future device gateway form separate trust boundaries. Students own their records; instructor and administrator role values exist for future scoped permissions.

| Abuse case | P0 mitigation | Future work |
|---|---|---|
| Session theft or replay | Random opaque tokens hashed at rest, expiry, HttpOnly, production Secure, logout revocation | Rotation, expired session cleanup, security monitoring |
| Cross-origin mutation | Exact Origin validation and SameSite cookies, no wildcard CORS | Edge CSRF and request filtering reviews |
| OAuth impersonation | Authlib OIDC discovery, state/nonce validation, verified email and subject identity, fixed callback | Live Google verification and account recovery |
| IDOR | Progress keyed by current-user ID, authenticated catalog | Per-resource authorization for future notebook and runs |
| Injection | Pydantic validation, SQLAlchemy parameters, React escaping, registered operation IDs | CSP nonce strategy, secure content publishing |
| Resource abuse | Body limit, bounded math input, timeout, safe errors | Distributed edge rate limits for login, resource quotas and device execution |
| Data leakage | No production secrets or real private keys stored, no exposed DB in production | Retention, backup encryption, audit trail |
| External attacks | Virtual fixed calculation only, no network target input, unavailable physical adapter | Isolated allowlisted lab targets and explicit authorization |

Textbook RSA is educational only. Never use the demonstrated tiny primes or raw exponentiation for real confidentiality, identity or integrity. Deployment requires review of ingress rate limits, CSP and TLS settings, secret rotation and dependency advisories. P0 does not claim penetration testing or production readiness.
