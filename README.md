# Fixdesk V2

**CS102 final · Option 1 (instructor approval to confirm).** Students report accommodation faults and track progress; staff handle requests only for their own residence.

## Current stack and scope

Per the user's revised infrastructure requirements: **Next.js** (`frontend/`), **FastAPI** (`backend/`), **Replit PostgreSQL**, **Replit Auth**, **Replit Publish**. No Supabase, Neon account, Vercel, Render, paid analytics provider, or runtime AI is required. Replit resource usage remains subject to the user's account allowances; this is not a promise of zero hosting cost.

The chosen forest-green midterm design and student → submit → confirmation → history journey are reused. Student search/status/category filters and staff queue, one-step status updates, residence analytics, new-request category priorities and open-request CSV use the actual API. Server-side event records go directly into PostgreSQL.

## Links and honest release status

- Published Replit URL: [https://fixdesk-final.replit.app](https://fixdesk-final.replit.app). Replit reports a successful build, but visibility is password-protected; an unauthenticated `/login` request redirects to Replit Shield. Public reviewer access and real-account acceptance are not verified.
- API docs: **`/docs`** (redirects to `/api/docs`) on the published host; public in preview now.
- Demo video: **PENDING user recording**.
- Real-provider account walkthrough and live multi-account/physical-phone verification: **PENDING**. A synthetic signed-identity browser isolation journey passed.
- Final repository: [TaryqLodge/fixdesk-final](https://github.com/TaryqLodge/fixdesk-final). This repository starts from a standalone snapshot and has no commit ancestry to the older [TaryqLodge/fix-desk](https://github.com/TaryqLodge/fix-desk) midterm repo.
- The final repo's six backlog issues are [#1–#6](https://github.com/TaryqLodge/fixdesk-final/issues); #1 is closed as implemented, and #2–#6 remain open. The older repo's issues and its separate [PR #7](https://github.com/TaryqLodge/fix-desk/pull/7) remain there.
- Final-repo [PR #7](https://github.com/TaryqLodge/fixdesk-final/pull/7) is a documentation-only update. Its check [47685989619](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685989619) passed; it remains open for independent human approval.
- `main` is protected: PR required, one approving review, passing `test` check, no force pushes or deletion. `.github/workflows/test.yml` runs tests, typecheck and the Next.js build; new-repository run [47685660987](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685660987) passed all workflow steps.
- Peer review, instructor invitation, deadline/Option 1 confirmation and final tag: **PENDING**.

## Fresh clone: Replit (recommended)

1. Import the repository into Replit with Node.js 24, Python 3.13 and built-in PostgreSQL. Replit supplies `DATABASE_URL` and `REPL_ID`; do not paste credentials into code. This project already has its database and runtimes configured.
2. Install: `pnpm install --frozen-lockfile && uv sync --frozen`.
3. On a **fresh development database only**, apply the initial schema and seed:
   ```sh
   uv run --frozen python -m backend.manage initial --development
   uv run --frozen python -m backend.manage snapshot --development
   git add docs/schema.md docs/migration-evidence.json
   git commit -m "Record populated database before priority migration"
   uv run --frozen python -m backend.manage priority --development
   uv run --frozen python -m backend.manage auth --development
   ```
   The initial step is idempotent; the migration tool refuses a manufactured “before” snapshot after priority has been applied. Do not repeat the priority step after users have changed data. No development migration command runs in a production build or startup.
4. Run the configured frontend and API workflows. The web service starts Next.js; the API service starts FastAPI, not the preserved Vite/Express code.
5. Log in. Verified new identities receive a student profile automatically; no linking or approval is required. No provider keys are required.

## Provisioning and identity verification

Authentication verifies Replit OIDC tokens on FastAPI, including signature, issuer, audience, expiry and nonce; PKCE/state bind the authorization code flow. Opaque, hashed, HTTP-only session tokens live in PostgreSQL. Sessions expire no later than the verified identity token and last at most eight hours. Writes require a CSRF token. No passwords, JWTs or role/residence choices enter the frontend.

A new, fully verified subject gets its own **student** profile in PostgreSQL in the same transaction as its session. The backend assigns the first existing demo residence/room; an empty installation creates `Demo Residence` / `Demo 101` as ordinary data, not startup DDL. No manual account linking, preapproved identity or residence-office approval is required.

Returning subjects retain their existing ID, role, email, residence, room and requests. Existing assessment identities remain functional. Email is display metadata, never an identity match: a duplicate/missing email uses a stable private alias rather than inheriting somebody else's seeded account. Previously pending subjects can simply sign in again.

Staff privileges must be assigned by a trusted backend/database operator after verifying the person and intended residence. No public staff-promotion route exists; roles or residence IDs sent in browser parameters or identity claims cannot grant permissions. Do not commit actual subjects, cookies, tokens or credentials.

Assessment still requires separate signed-in users for the two-account test. Use two real student identities and an existing authorized staff identity; no role-switch shortcut or shared student session is provided. Development user data does not automatically propagate to an existing production database.

The OIDC issuer defaults to the native provider. `ISSUER_URL` is trusted **server-only** configuration used by the native browser-testing harness; it must exactly match the provider's advertised issuer, including any trailing slash. Never accept an issuer from requests or leave a test override active after testing.

## Run and test

```sh
pnpm test                                  # PostgreSQL API + preserved seed tests
pnpm run typecheck                        # all TypeScript packages, including Next.js
pnpm --filter @workspace/frontend build   # production Next.js build
python scripts/export-openapi.py          # export FastAPI contract and regenerate clients
```

GitHub Actions runs the test suite, workspace typecheck and Next.js production build on pull requests and pushes to `main`.

Use `uv run --frozen python ...` in a clone where Python dependencies are not already on PATH. Tests create an isolated PostgreSQL schema **inside a rollback transaction for every test**, never change public application fixtures, and refuse a Replit production run. Signed-token tests use generated RSA keys; this is cryptographic verification, not evidence of a completed real-account OAuth walkthrough.

In a conventional local shell:

```sh
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8080 --no-access-log
# Separate shell, with local-only API_INTERNAL_URL=http://localhost:8080:
pnpm --filter @workspace/frontend dev
```

Set a local PostgreSQL `DATABASE_URL` privately. A real OAuth walkthrough needs the registered Replit application's reachable callback URL. Do not replace it with a local fake-login endpoint.

### Docker

Both Dockerfiles and `compose.yaml` are included. Docker is for portability/local verification; Replit publishing uses its native processes, not containers.

```sh
# Create an ignored local .env with a random hex POSTGRES_PASSWORD.
# Include REPL_ID only for the registered Replit client; never copy user passwords.
docker compose build
docker compose up -d --wait
docker compose exec backend python -m backend.manage initial --development
docker compose exec backend python -m backend.manage snapshot --development
# Review/retain the BEFORE evidence before the next step.
docker compose exec backend python -m backend.manage priority --development
docker compose exec backend python -m backend.manage auth --development
docker compose exec backend python -m pytest tests -q
```

Open `http://localhost:3000/login`; the Next.js server proxies `/api` internally to FastAPI. Local Docker does not bypass real identity verification. Local data persists in the named volume. `docker compose down` keeps data; **`docker compose down --volumes` deletes that local database**.

`python scripts/verify-docker.py` builds and runs a uniquely named disposable stack with an internally generated temporary credential, tests the PostgreSQL migrations/API and production Next.js HTTP server, verifies a request and status history survive restarting both app services, then deletes **only that disposable stack and its volume**. It never receives Replit database credentials. See [actual test evidence](docs/test-results.md) for the observed result.

## Publishing

See [Replit publishing instructions](docs/publishing.md). Both active artifact services have production commands configured. The current deployment build succeeded, but password visibility blocks anonymous reviewer access. The production schema diff could not be independently inspected in this agent session; verify it in Replit Publishing along with live `/docs`, real sign-in, two-account isolation, mobile layout and deployed health. No schema writes occur in a build/start command.

## Reuse, AI tools and limitations

- Reused **my own** midterm prototype in `artifacts/fixdesk/`, its palette/journey, deterministic `backend/seed.py`, `seed.sql`, portable `schema.sql`, and the eight original seed tests.
- Midterm docs are retained in `docs/midterm/`; the supplied final kit is retained in `docs/final-kit/`, with original uploads still present.
- Replit Agent assisted with implementation, tests, migration verification, configuration and documentation. Its frontend design helper ported the existing UI into Next.js. No runtime AI is used.
- Actual verification and known gaps: [test results](docs/test-results.md), [build log](docs/build-log.md), [rubric audit](docs/rubric-audit.md).
- Never create or push `final-submission` until the user has reviewed the live app, recorded the demo and completed this README.
