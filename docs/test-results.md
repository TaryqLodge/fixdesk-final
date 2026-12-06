# Actual verification results

## Replit development PostgreSQL — 2026-12-06

- `python -m backend.manage initial --development` executed twice: both returned 2 residences, 120 rooms, 122 users, 4 categories, 100 requests and 198 history rows.
- `python -m unittest discover -s tests -v`: **8 passed**, original seed tests unchanged. These original tests use SQLite solely for deterministic fixture validation, not as the runtime database.
- `python -m backend.manage snapshot --development`: recorded real 100-row count and original-column SHA256 into `docs/schema.md` **before** migration 002; expectation committed before executing DDL.
- `python -m backend.manage priority --development`: **100 before/after; identical original-column hash; 100 normal priorities, 0 nulls**. No drop or reseed between snapshot and alteration. See `migration-evidence.json`.
- `python -m backend.manage auth --development`: migrations 003–004 applied identity, sessions, events and request-deletion audit support.
- `pnpm test`: **56 passed**, 1 upstream Starlette/httpx deprecation warning, 12.68 seconds in the observed run. Includes original seed tests and PostgreSQL/API/auth/CRUD/migration cases.
- `pnpm run typecheck`: passed for all five checked workspace packages, including Next.js, after integration fixes.
- The frontend implementation's `pnpm --filter @workspace/frontend run build`: passed.
- Through the actual shared proxy: `/api/health` **200** with connected database; `/api/me` **401** without a session.
- Real provider discovery at `https://replit.com/oidc/.well-known/openid-configuration` succeeded. Advertised signing algorithms RS256/PS256 are supported by FastAPI verification. This is provider connectivity, **not** proof of a completed human login.
- Actual `/api/login` returned **302** to replit.com with **S256 PKCE**, state and nonce, and `/api/callback` redirect path. No tokens were logged.
- Mobile-sized screenshot at **375×812** showed the public login page rendering correctly. The signed synthetic browser journey screenshots are described below.

## Automated coverage

Missing/invalid/expired session; real RSA signature, issuer, audience, expiry and nonce validation; own access; same-residence student isolation; cross-residence student/staff list/detail/update; create with server-owned fields and initialized history; eleven invalid input cases; student forbidden actions; exact next-stage transitions; skip/reverse/repeat/final conflicts; injected failure rolls status/history back together; literal search/status/category filters and late flags; staff-only analytics; residence-isolated future defaults; scoped formula-safe CSV; scoped PostgreSQL events; CSRF; server logout; session revocation on identity remap; public docs/private categories; actual populated DDL preservation in rollback fixtures; automatic profiles only after verified identity and one-use state consumption.

Tests use actual PostgreSQL schemas and rollback transactions, not a SQLite API substitute. OAuth network responses are mocked only where needed to exercise deterministic signed-token callbacks. The suite never maps or edits the application's public demo users.

## Docker

`python scripts/verify-docker.py` **exited 0** after actual execution:

- Built both backend and production Next.js frontend images.
- Started PostgreSQL 16, FastAPI and Next.js through Docker Compose; all services became healthy.
- Ran initial seed, pre-migration snapshot, actual populated priority migration and auth schema in the disposable PostgreSQL container.
- Observed the same **100 original requests/hash preserved, 100 normal priorities, zero nulls**.
- Ran **56 tests passed**, 1 upstream deprecation warning, **9.91 seconds** inside the backend container.
- Actual container HTTP: Next.js `/login` **200**, Next.js-proxied FastAPI→PostgreSQL `/api/health` **200**, frontend-proxied unauthenticated `/api/me` **401**.
- Created a disposable request and status-history row, restarted frontend and backend while PostgreSQL remained running, and verified both records persisted.
- Removed only the uniquely named verification containers, network and disposable volume. No Replit database credentials or application rows were used.
- Full final build/execution output is retained in ignored `generated-artifacts/final-docker-audit.log`.

The migration tool's snapshot environment label originally defaulted to “Replit development PostgreSQL” inside the Docker run. Compose now explicitly sets the evidence label to “Docker local PostgreSQL”; this reporting-only correction does not change the observed database execution.

## Automatic first-login profiles — 2026-12-06

- `pnpm test`: **56 passed**, 1 upstream deprecation warning, 12.68 seconds in the final observed run.
- Added complete server login/callback/session tests using real RSA-signed tokens and rollback-isolated PostgreSQL.
- Verified first-login student assignment, server-owned residence/room, ignored staff claims, returning profile/request preservation, logout invalidation, two newly provisioned accounts isolated within the same residence, all five existing assessment profiles retained, email-collision takeover prevention, previously pending identities admitted, all five failed identity checks preventing provisioning, and an empty installation receiving a demo room.
- The earlier signed-unmapped-denial requirement was explicitly replaced by the user's automatic student-provisioning requirement.
- Native browser-test setup exposed a trailing-slash issuer URL mismatch. Discovery URL construction now avoids a double slash, while issuer equality remains exact. Two regression cases cover canonical trailing-slash discovery and rejection of a different advertised issuer.
- CRUD audit added owner-only deletion for a student's own Submitted request. A PostgreSQL event records deletion; prior request events are retained with nullable request references, and status-history rows are removed with the deleted request. Regression coverage confirms foreign/staff/started requests cannot be deleted.
### Browser login journey — passed

Used the native authentication testing harness with fresh synthetic identities and the real browser `/login` → `/api/login` → `/api/callback` journey. The trusted server test issuer supplied signed identities; identity verification was not bypassed. No real-person credentials were entered.

1. Account A signed in for the first time and reached the student dashboard immediately with a PostgreSQL profile and assigned residence/room.
2. Created one request through the existing UI and confirmed it remained after reload.
3. Logged out; `/api/me` returned **401**.
4. Account B signed in with a different subject and malicious staff/residence claims. It remained a **student**, assigned server-side to the same residence/room. Its dashboard did not list A's request; direct request API returned **404**, staff analytics **403**.
5. Logged out B and signed back in with A's original identity. A retained the same user ID and original request; direct request API returned **200**.
6. Final logout returned to `/login`, with `/api/me` **401**.

Captured signed-in screenshots for both accounts. Restored the default native issuer and confirmed `/api/login` redirected to `replit.com`. Removed only the two exact synthetic profiles and their single test request/history/events; verified the unrelated request count was preserved. No UI files, real assessment profiles or actual user requests were changed.

## GitHub Actions — 2026-12-06

- Final repo `TaryqLodge/fixdesk-final` run [47685660987](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685660987) succeeded on the standalone `main` snapshot. The GitHub job reports success for tests, typecheck and Next.js production build.
- Final-repo PR #7 is a documentation-only update for this evidence. Its own check [47685989619](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685989619) passed; independent human approval remains pending. The main-branch run above is not presented as the PR's check.
- The old repo `TaryqLodge/fix-desk` had successful workflow run [47684415223](https://github.com/TaryqLodge/fix-desk/actions/runs/47684415223), which ran the maintained test command, workspace typecheck and Next.js production build.
- The old repo result is separate; it is not substituted for the final repo's own run.

## Replit deployment — 2026-12-06

- `getDeploymentInfo` reports the app deployed at [https://fixdesk-final.replit.app](https://fixdesk-final.replit.app), autoscale, with a successful current build and `password` visibility.
- An unauthenticated `HEAD /login` request returned **307** to Replit Shield. The production app therefore is not anonymously accessible; no password was requested or handled.
- The production schema diff could not be independently inspected in this agent session; Replit reports that production database access requires an authenticated user. Review the schema diff in the Replit Publishing interface before treating the production data state as verified.

## Still pending — not claimed

- Real-provider account walkthrough after the automatic-provisioning change.
- Real-person multi-account isolation through screens/direct URLs/API.
- Phone verification (authentication is not bypassed).
- Physical-phone usability target and peer review.
- Verify live `/docs`, production schema, sign-in and two-account isolation with the intended reviewer access.
- An independent human review for old-repo PR #7 is still pending; that PR is not part of this standalone final repository.
- Required demo video and final tag.
