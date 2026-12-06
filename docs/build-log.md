# Genuine work-session log

## 2026-12-06 — native-infrastructure final upgrade

1. Read the supplied final kit and existing midterm source, schema, deterministic seed generator and tests. Preserved the kit separately and retained the prototype. The first request for external-provider configuration was dismissed; no Supabase values were saved.
2. User explicitly changed the stack to Replit PostgreSQL/Auth/Publish while retaining Next.js and FastAPI, adding Docker portability and PostgreSQL event tracking. No extra paid provider was connected.
3. Confirmed the development PostgreSQL public schema was empty, then applied the six-table initial migration. Seeded and reran the seed, observing exactly 2/120/122/4/100/198 rows. The eight original tests passed unchanged.
4. Recorded the real 100-row original-column hash and expectation in schema documentation, committed it, then applied the populated priority migration. Count/hash were unchanged; all 100 priorities were normal and none null. Added unique opaque subject mapping, server sessions, one-use OIDC state and event tables.
5. Ported the existing chosen UI to Next.js using Replit Agent's frontend helper. Built FastAPI with actual server scope, PKCE/OIDC validation, CSRF, request workflow transactions, resolution analytics, future-only category defaults, CSV and events. No fake login, browser seed or runtime AI.
6. Ran PostgreSQL/API/cryptographic-token/migration tests with rollback-isolated fixtures: 37 cases passed. Exported the real FastAPI contract and regenerated workspace clients. Fixed actual integration issues: Next.js multi-label proxy-origin allowance; OIDC provider advertises PS256 as well as RS256; logout must confirm server invalidation rather than silently pretending success.
7. Switched managed frontend/API services to Next.js and FastAPI and verified actual proxy responses (health 200, anonymous identity 401, OIDC login 302 with S256 PKCE). Preserved old source but removed it from active service commands. Actual Docker Compose execution completed: both images built, real PostgreSQL migrations verified, all 37 tests passed inside the container, HTTP checks passed, disposable resources cleaned up. Public login screenshot passed at 375×812.
8. The initial lookup of a guessed GitHub repository name returned 404. The final audit identified `TaryqLodge/fix-desk`; no pushes/PRs are claimed. Production metadata reports not published. No final tag or demo video was created.

No real account walkthrough, peer feedback, physical-phone check, instructor approval or live URL is claimed.

## 2026-12-06 — assessment sign-in diagnosis

- User requested two student demo accounts and one staff account, without residence-office onboarding; real identity verification and isolation remain mandatory.
- No verified identity had completed the callback; no real demo identity was mapped. No accounts or passwords were invented.
- Browser diagnosis reached the real provider authorization page. In an embedded frame it displayed a preview-specific account restriction; top-level navigation displayed the normal provider choices. Human provider sign-in was not completed.
- Changed the login action to open a standalone tab **only when embedded**, with an explicit explanation. Standalone use retains same-tab sign-in. Removed residence-office wording from login and unmatched-account screens.
- Signature, issuer, audience, expiry, nonce, PKCE/state, identity mapping and all data scopes remain unchanged. Real demo-account setup is still pending the user's provider sign-in.
- Browser confirmation: the embedded login link has a new-tab target and opens the normal real-provider sign-in page without the preview-only account notice. Standalone login retains the same-tab target. A locator click did not register initially; a coordinate click opened the tab. Anonymous focus refresh was subsequently adjusted not to unmount the login link during interaction.
- Regression suite: 37 tests passed; frontend typecheck passed. No authenticated callback or signed-in dashboard result is claimed.

## 2026-12-06 — automatic verified-student access

- The user explicitly replaced manual linking/preapproval with automatic access after verified sign-in. Updated current instructions and access documentation; preserved the supplied kit and original seed/tests.
- After full identity verification and expiry checks, first-time subjects receive distinct student profiles and server-assigned demo residence/room. Email collisions cannot claim existing profiles; returning users retain their IDs, roles, assignments and requests.
- Profile, session and login event share the PostgreSQL transaction. Existing pending subjects no longer need approval; they can sign in again. No public role-promotion endpoint, UI change, schema migration, dependency or unrelated functionality was added.
- Added full server login/callback tests, returning-user and two-account isolation coverage, retention of all five assessment fixtures, failed-identity rejection and empty-installation defaults. Final `pnpm test`: **55 passed**, one upstream deprecation warning.
- The browser-test issuer uses a trailing slash. Corrected only discovery URL construction and retained exact issuer equality; the browser harness must configure the canonical issuer exactly. Production defaults to the native provider.
- Full browser journey passed with signed synthetic identities: automatic first login, UI request creation/reload, logout, second-account isolation and blocked staff escalation, then same-account return preserving the request. Restored the native issuer; removed only the two generated test profiles and one test request, preserving other requests.

## 2026-12-06 — final rubric audit and CRUD completion

- Audited all four assignment parts against current code, tests, live development-schema metadata, Docker execution, local Git history and the read-only GitHub API.
- Replaced the missing request-delete capability with a minimal owner-only DELETE for unstarted student requests, a confirmation in the existing detail UI, safe role/scope/stage checks and persistent `request_deleted` events. Migration 004 applied to development.
- Added an ERD matching all 12 observed public tables. The prior `architecture.svg` is explicitly identified as the preserved midterm sketch.
- Final local and Docker suites: **56 passed**. Docker verified Next.js→FastAPI→PostgreSQL health, invalid/API access checks, and request + status-history persistence after both application services restarted.
- GitHub `TaryqLodge/fix-desk` was confirmed to exist. Read-only audit found no Issues or PRs and an unprotected `main`; the local worktree has no GitHub remote and local/remote main histories differ. No external repository state was changed.
- Remaining human/external work is listed in `docs/rubric-audit.md`; no real-person login, human PR review, branch protection or publication is claimed.
