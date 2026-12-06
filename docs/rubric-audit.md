# Fixdesk final assessment audit

Audit date: 2026-12-06. Evidence below is from the current source, Replit development PostgreSQL, the passing automated suite, actual Docker Compose execution and GitHub API. “Passed” means the named check actually ran; it does not imply an instructor or real assessment user accepted it.

## Part 1 — Application and evidence

| Requirement | Result and evidence |
|---|---|
| Next.js + FastAPI in Docker | **Passed.** `frontend/Dockerfile`, `backend/Dockerfile`, `compose.yaml`; `python scripts/verify-docker.py` built and started the real stack. |
| Frontend/backend round trip | **Passed in Docker.** The production Next.js server proxied `/api/health` to FastAPI and PostgreSQL (200, connected). The proxied anonymous `/api/me` returned the expected 401. |
| Deliberately invalid request | **Passed by API tests.** `tests/test_api.py::test_specific_invalid_create_fields` sends malformed/extra/forged create fields; backend rejects them with 422. This is an authenticated API test, not the unauthenticated curl check. |
| Acceptance check | **Browser journey passed with synthetic signed OIDC test identities:** first login, create/read after reload, logout, second-account isolation, and returning-account data retention. This is not a human provider login or instructor acceptance. The new delete action has API tests but has not had a separate interactive human review. |
| Permission log and commit history | `docs/access-matrix.md`, `docs/build-log.md`, `docs/test-results.md`. The final repo begins with a standalone root snapshot; its history has no parent from the older `fix-desk` repo. |

Docker evidence from the final run: both images built; PostgreSQL migrations and **56 tests passed**; `/login` returned 200; frontend-proxied PostgreSQL health returned 200; app services restarted and a request plus status history remained in the named PostgreSQL volume. The script removed only its uniquely named disposable stack and volume. Output: ignored `generated-artifacts/final-docker-audit.log`.

## Part 2 — Data and operations

| Requirement | Result and evidence |
|---|---|
| Database schema diagram | `docs/database-schema.md` is a Mermaid ERD for the 12 public tables. Compared with the live PostgreSQL `information_schema` and migrations. The older `docs/architecture.svg` remains a labelled midterm sketch, not the current DB diagram. |
| Reviewed migrations | `backend/migrations/001_initial.sql` through `004_request_deletion_event.sql`; migration 002's populated before/after count and original-column hash are recorded in `docs/migration-evidence.json` and `docs/schema.md`. Migration 004 was applied to development only. Docker applies all four migrations in the disposable database. |
| Create/read/update/delete | **Passed.** Create `POST /api/requests`; read `GET /api/requests` and `/api/requests/{id}`; update staff status `PATCH /api/requests/{id}/status` and category defaults; delete `DELETE /api/requests/{id}` is owner-only for `Submitted` requests. Delete preserves an event, removes request status history with the hard-deleted request, and denies foreign, staff and already-started deletion. Regression test: `test_request_crud_delete_is_owner_scoped_and_audited`. |
| Persistence across restart | **Passed in Docker.** The verifier creates a disposable request and history row, restarts both app services while keeping PostgreSQL up, then confirms both rows still exist. |

Development DB observation after applying migration 004: 2 residences, 120 rooms, 123 users, 4 categories, 100 requests, 198 status-history rows, 8 events. The 123 current user profiles include 122 original seeded users; no identity values were inspected for this audit. The profile count is not the evidence for Docker persistence; the disposable-volume restart probe is.

## Part 3 — Authentication and access control

| Requirement | Result and evidence |
|---|---|
| Real authentication | Replit OIDC code in `backend/auth.py` performs server-side signed-token verification, PKCE/state and session setup. The end-to-end browser journey used the native signed test issuer; **a real person's provider sign-in is still unverified**. |
| FastAPI scope | `backend/main.py` derives student scope from verified user ID and staff scope from assigned residence. Out-of-scope request IDs return 404; staff operations are role-checked server-side. |
| Access matrix | `docs/access-matrix.md`. |
| Five identity checks | Tests cover signature, issuer, audience, expiry and nonce rejection (`tests/test_api.py::test_identity_signature_issuer_expiry_audience_nonce`; `tests/test_auth_profiles.py::test_failed_identity_never_creates_profile`). Invalid identities do not get profiles/sessions. |
| Two-account isolation | Automated and browser checks use two different signed subjects in the same residence. Account B could not list or read A's request (404) and could not use staff analytics (403); a claimed staff role did not elevate it. A later sign-in retained A's profile/request. |

Additional controls tested: missing/expired session 401, CSRF, role-specific operations, cross-residence staff scope, row-lock/atomic status-history changes, and rejected forged owner/room/status fields.

## Part 4 — Repository workflow and events

| Requirement | Result and evidence |
|---|---|
| GitHub Issues backlog | **Created in the final repo.** Issues [#1–#6](https://github.com/TaryqLodge/fixdesk-final/issues) reflect the six local backlog tickets. #1 is closed as implementation complete; #2–#6 remain open for human/live acceptance or release work. The older repo's issue records remain separate. |
| Protected `main` | **Enabled in the final repo.** GitHub confirms `main` requires a PR, one approving review and passing `test` status; administrators are included; force pushes and deletions are disabled. |
| Tested/reviewed pull requests | Final-repo [PR #7](https://github.com/TaryqLodge/fixdesk-final/pull/7) is open with a documentation-only CI evidence update. The initial source snapshot's Actions run [47685660987](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685660987) and PR check [47685989619](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685989619) succeeded; one independent human approval remains pending. The older repo's separate PR #7 is unreviewed and does not substitute for this review. |
| Persistent events | **Passed.** PostgreSQL `events` records login, request creation, status changes, category-default changes, exports, and dashboard/detail views. `tests/test_api.py` verifies database writes and account scope; Docker uses persistent PostgreSQL volume storage. Request deletion detaches earlier request events and records `request_deleted`. |

## Outstanding manual submission steps

1. Obtain an independent human approval for final-repo PR #7 before merging. Future changes must also use reviewed PRs under protected `main`.
2. Perform a real Replit-provider sign-in and reviewer-led acceptance; verify the intended assessment student/staff identities. Synthetic test identities are not real assessment accounts.
3. Review the production schema diff in Replit Publishing and decide whether assessment reviewers need public access. The deployment URL is [https://fixdesk-final.replit.app](https://fixdesk-final.replit.app); Replit reports a successful build but password visibility, and unauthenticated `/login` redirects to Replit Shield. Verify production schema, login, two-account isolation and mobile layout with the intended reviewer access.
4. Complete any required peer/instructor feedback, physical-phone check, demo video, and final README/release evidence.

**Overall:** the core application and Docker/database/security checks pass locally; the final repo is separate from the old repo, has six Issues and protected `main`, its GitHub Actions run succeeded, and a successful Replit deployment build exists. Reviewer access, production schema review and real-user/live acceptance remain outstanding, so this audit does **not** claim the submission is fully complete.
