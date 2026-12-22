# Database design

```mermaid
erDiagram
 USERS ||--o{ EXTERNAL_IDENTITIES : identifies
 USERS ||--o{ SESSIONS : owns
 USERS ||--o{ LESSON_PROGRESS : records
 DOMAINS ||--o{ CATEGORIES : groups
 CATEGORIES ||--o{ MODULES : contains
 MODULES ||--o{ LESSONS : contains
 LESSONS ||--o{ LESSON_PROGRESS : tracks
```

Implemented tables use UUID identifiers, unique email/domain/module slug, composite category and lesson slug constraints, provider/subject external identity key, hashed session token primary key, user/lesson progress key, UTC timezone-aware timestamps and explicit restrictive content deletion. User deletion cascades identities, sessions and progress. Foreign-key lookup indexes and session-expiry index support query paths. Progress upserts atomically with PostgreSQL ON CONFLICT. Status check constraints prevent arbitrary values. Domain capabilities are JSONB; seed is idempotent for existing keys.

Deferred entities: learning paths and path lessons, immutable lesson revisions and scenes, challenge definitions/attempts, experiment definitions/runs/results, ordered execution events, topology snapshots, notebook entries and observations, devices/capabilities and physical runs. Ownership FKs, run IDs, ordered event keys and versioned JSONB configurations should be designed with real content and hardware requirements. Avoid storing private cryptographic secrets. Alembic revisions are immutable after merging, with explicit upgrade/downgrade and schema drift checks.
