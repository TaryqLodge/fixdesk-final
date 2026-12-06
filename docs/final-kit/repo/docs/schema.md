# Schema and migrations
## Relationships
- residences 1:N rooms and users; room belongs to same residence as student.
- users 1:N requests; categories 1:N requests; requests 1:N status_history; changed_by references users.
- users.auth_subject: unique nullable UUID for mapping explicitly provisioned Supabase identities; only mapped accounts may sign in. Never authorize based on a client-supplied email, role or ID.
- residence_category_settings: composite PK (residence_id, category_id); default_priority low/normal/high. Missing row defaults to normal. Staff can change settings only within their residence.
- requests.priority: low/normal/high, non-null; use category default for new requests. Existing requests retain priority when settings change.
- Store UTC timestamps; generate IDs safely on server (PostgreSQL identity/sequence initialized above seed maximum). Preserve existing seed IDs. Use foreign keys and enforce same-residence room association; use transactions for writes.

## Migration plan (not executed on PostgreSQL in this kit)
1. Versioned initial migration from backend/schema.sql; seed the fresh demo DB with backend/seed.sql. Verify existing counts and foreign keys. Add explicit identity mapping and safe ID generation before live writes; preserve seed rows.
2. **Populated-table migration:** only after verifying 100 existing requests, add `priority VARCHAR(10) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high'))` to requests. Create scoped category settings. Use migration version tracking; run once.

### Record before executing migration 2
Expected: 100 rows on fresh demo seed, all old IDs and original fields unchanged, 100 rows with normal priority, zero nulls. If count differs, record actual pre-migration count and revise expectation before executing. Record date, environment and pre-migration count/hash or ordered export of original columns in build log; commit this expectation before running.

### Record after executing migration 2
- Date/environment: PENDING
- Pre/post row counts: PENDING
- Original-column comparison: PENDING
- Normal priority count / null count: PENDING
- Command, migration version and actual result: PENDING

Use PostgreSQL, not SQLite, for this evidence. Never insert or edit fabricated output. Do not drop/reseed existing rows to simulate a migration.
