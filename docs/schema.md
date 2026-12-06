# Schema and populated migration evidence

Database: Replit development PostgreSQL. Original final-kit schema instructions are preserved in docs/final-kit/.

## Recorded BEFORE migration 002

- Recorded UTC: 2026-12-06T15:46:29.813937+00:00
- Request count: 100
- Original-column SHA256: `e456fee5e04527b3b8b30407b0fb8ffb7f6df8662cd89774ca8a78c2049c88e5`
- Hash input: ordered JSON of id, user_id, category_id, title, description, status, created_at; UTC.
- Expectation: preserve request count and original-column hash; all existing requests gain normal priority; zero nulls.
- Migration 002: NOT YET EXECUTED at this snapshot.

## Relationships and deployment

Initial migration creates six linked domain tables. A composite room/residence foreign key enforces room scope. Identity columns generate IDs above the preserved seed maximum. Auth subjects are unique opaque Replit subjects; verified first-time subjects receive new student profiles automatically, while existing profiles are retained. Sessions, one-use OIDC state and events are PostgreSQL-backed. Category defaults are keyed by residence/category and affect new requests only. Migration 004 adds the request-deletion audit event. See the current ERD below.

Development migration commands are explicit, never startup/build hooks. Replit Publish applies the development-to-production schema diff; do not run this development migration tool against production.

## Current database diagram

The diagram shows all 12 current public tables, keys and relationships, including the migration registry and OIDC/event tables. See [`database-schema.md`](database-schema.md). The older `architecture.svg` is a preserved midterm sketch, not the database ERD.

Migration 004 extends the allowed event names to retain student request-deletion events; it does not alter existing request rows.

## Observed AFTER migration 002

- UTC: 2026-12-06T15:46:49.826307+00:00
- Request count: 100
- Original-column SHA256: `e456fee5e04527b3b8b30407b0fb8ffb7f6df8662cd89774ca8a78c2049c88e5` (unchanged)
- Normal: 100; null: 0.
- No drop, reseed, or original-column update performed.
