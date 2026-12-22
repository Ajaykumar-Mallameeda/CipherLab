# ADR 0004 — Authentication authority

Accepted: API-owned opaque hashed sessions and Authlib Google OIDC; browser access via Next same-origin proxy. Explicit dev-only account with production fail-closed config. Google credentials pending. No session token in local storage.

Reference: [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) documents registered redirects, state, nonce and identity claims.
