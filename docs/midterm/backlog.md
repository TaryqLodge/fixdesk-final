# Six tickets
Autonomy scale: A = agent can implement from explicit acceptance criteria; H = human decision or external verification required. Review every PR, never give the agent secrets, never claim tests were run unless observed.

| Ticket | Scope | Autonomy | Acceptance criteria |
|---|---|---|---|
| 1 | Schema and seed data | A | Given a fresh database, run schema then seed; exactly 2 residences, 120 rooms, 122 users (120 students, 2 staff), 4 categories, 100 requests (50/residence), 198 history rows. All FKs valid; histories end at current status; repeat seed yields unchanged counts. `python backend/seed.py` and `python -m unittest discover -s tests -v` pass. Synthetic emails only. |
| 2 | Auth and access | A + H (configure Supabase) | FastAPI verifies JWT; unauthenticated returns 401; student sees only own records, staff only assigned residence; another tenant's ID returns 404; no trusted client role/user ID. Tests with two accounts. |
| 3 | Request API and status workflow | A | Valid create returns 201 with Submitted and initial history; invalid category/title/description returns 422; only scoped staff can advance Submitted → In progress → Resolved; skip/reverse/final changes return 409; changes and history atomic. |
| 4 | Next.js UI and integration | A + H (peer review) | Dashboard, create, confirmation, detail and staff queue work at 320px+; API wired; loading/empty/error states and search/filter work; form validation gives specific errors; no data retained on sign-out. |
| 5 | Migration and extras | A | Write expectation before adding required priority column to populated requests; run migration against PostgreSQL, show before/after counts and no nulls; add scoped analytics, staff category priority settings and CSV export; tests include isolation. |
| 6 | Deploy and submit | H + A | Vercel and Render URLs work; /docs public; PostgreSQL connected; real two-account tests and phone walkthrough; at least six backend tests with one command; README, Git PRs, build log, demo link and final tag completed. |

## Ticket 1 implementation notes
Files: `backend/schema.sql`, `backend/seed.py`, `backend/seed.sql`, `tests/test_seed.py`. Use a fresh demo database only. No real credentials, emails or records. SQL is generated deterministically, with explicit IDs and `ON CONFLICT (id) DO NOTHING`. Run generator after changing fixtures and commit generated SQL. `docs/seed-test-results.txt` records eight local passing tests using SQLite with foreign keys enabled; PostgreSQL execution is a later task, not claimed here.
