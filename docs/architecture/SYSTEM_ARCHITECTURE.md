# System architecture

```mermaid
flowchart LR
  Browser[Next React browser] -->|same-origin HTTPS| Web[Next route and proxy]
  Web -->|REST v1| API[FastAPI modular monolith]
  API --> Identity[Identity and authorization]
  API --> Curriculum[Domain and curriculum services]
  API --> Progress[Learning records]
  Identity --> DB[(PostgreSQL)]
  Curriculum --> DB
  Progress --> DB
  Identity --> Google[Google OIDC]
  Browser --> Virtual[Local deterministic virtual adapter]
  Virtual --> Renderer[SVG / Canvas event renderer]
  API -. future authorized gateway .-> Device[Physical laboratory]
```

The frontend holds draft inputs, visual state, inspector selection, scene navigation and playback state. Backend owns identities, roles, catalog, assessed learning and saved records. The progress vertical slice is ungraded self-reported metadata review. Domain capabilities are returned from the registry and determine contextual navigation. Next rewrites browser calls to FastAPI on the internal network; browser authentication cookies are HTTP-only and issued by the API. API calls validate ownership without accepting another user's ID. The protected Next layout verifies the session against the API before rendering; authoritative access is always enforced by the API.

FastAPI is a modular monolith divided initially into identity (`auth`), configuration (`core`), persistence (`database`), schemas and versioned routing. Split routing, services and repositories by domain as complexity requires. PostgreSQL transactions and constraints enforce ownership and references. Use typed OpenAPI generated contracts. Python and TypeScript execution paths must use reference vectors whenever both implement the same trusted operation.

Curriculum scene data references registered trusted operation identifiers and renderer identifiers. Versioned revisions are immutable after publication. Content contains structured text and bounded inputs, never executable JavaScript. P0 includes scene contracts and metadata, deferring revision tables until content migration.

Offline virtual calculations need no API after inputs and code load. P0 requires network for catalog and progress; failed writes show an error. Future versioned local drafts and an outbox should reconcile using server revision identifiers and explicit conflict handling. Never accept client assessment scores or device results as authoritative.

Development uses loopback web and PostgreSQL, internal API. Staging and production use HTTPS reverse proxy or managed ingress, private API and database, distinct secrets, explicit migrations and backups. Observability requires request IDs, readiness, error counts, latency, experiment failure and hardware disconnect metrics; P0 logs request status and timing.
