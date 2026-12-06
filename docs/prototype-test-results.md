# Actual prototype verification

## Supplied seed verification

Commands run from the repository root:

```text
$ python backend/seed.py
Wrote seed.sql

$ python -m unittest discover -s tests -v
test_all_stages ... ok
test_balanced_residences ... ok
test_committed_seed_matches_generator ... ok
test_counts ... ok
test_foreign_keys ... ok
test_history_matches_status ... ok
test_history_same_residence ... ok
test_idempotence ... ok

Ran 8 tests in 0.064s
OK
```

Verified fixture counts: 2 residences, 120 rooms, 122 users (120 students and 2 staff), 4 categories, 100 requests and 198 status-history records. Each residence has 50 requests. The original schema, generator, SQL, tests and Part 2 documents were preserved.

The prototype fixture export uses SQLite in memory to execute the original schema and generator, then exports the original table/column structure to JSON. Regenerate with `python scripts/export-seed.py`.

These seed tests do not establish browser usability or replace actual peer review.

## Frontend checks

- `pnpm --filter @workspace/fixdesk run typecheck` — passed.
- `PORT=25099 BASE_PATH=/ pnpm --filter @workspace/fixdesk run build` — passed; Vite built 1,675 modules.
- Running dashboard screenshots: 1440px and 768px variant A, 390px variant B, 320px variant C — loaded without visible overflow or application errors.

## Store behavior checks

The actual TypeScript store was bundled with esbuild and imported in Node with an in-memory localStorage adapter. **10 assertions passed**:

1. Original dataset counts match all six required counts.
2. Stage order is Submitted → In progress → Resolved; invalid/terminal stages have no next stage.
3. New request is persisted with a unique ID and Submitted history.
4. A student cannot advance a request.
5. Staff from the other residence cannot advance a request.
6. Matching staff advance Submitted to In progress.
7. A stale repeat action is rejected.
8. Matching staff advance In progress to Resolved.
9. Resolved requests cannot advance or reverse.
10. A failed storage write returns an error rather than success.

These are store-level assertions, **not end-to-end browser tests**. They do not establish interactive form behavior or every screen/variant/viewport combination. Real peer review and retest evidence remain pending.
