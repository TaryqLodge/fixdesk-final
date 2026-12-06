# Fixdesk V2

CS102 final accommodation-maintenance app. Current user-approved stack: Next.js, FastAPI, built-in Replit PostgreSQL, Replit Auth and Replit Publish. This supersedes the external-provider requirements in the archived final kit.

## Run and verify

- Managed `artifacts/fixdesk: web` starts `@workspace/frontend` (Next.js in `frontend/`).
- Managed `artifacts/api-server: API Server` starts Python Uvicorn (`backend.main:app`).
- `/api/*`, `/docs`, `/health` route to FastAPI; `/` and frontend routes to Next.js.
- `pnpm test` — combined PostgreSQL API and preserved seed tests.
- `pnpm run typecheck` — all TypeScript packages including frontend.
- `pnpm --filter @workspace/frontend run build` — Next.js production build.
- `python scripts/export-openapi.py` — export FastAPI contract and regenerate workspace clients.
- `python scripts/verify-docker.py` — actual disposable Docker Compose build/run/migration/test verification.

## Source of truth

- `AGENTS.md`, `README.md`, `docs/prd.md`, `docs/access-matrix.md`.
- `backend/migrations/` — versioned SQL, explicit development execution only.
- `backend/manage.py` — development seed/migration/snapshot/private mapping commands.
- `docs/schema.md`, `docs/migration-evidence.json`, `docs/test-results.md` — actual evidence.
- `docs/publishing.md`, `docs/git-workflow.md`, `docs/rubric-audit.md` — release procedure and honest gaps.
- `artifacts/*/.replit-artifact/artifact.toml` — active service commands/routing; edit through artifact validation.

## Preservation and safety

- `artifacts/fixdesk/` and old Express source are preserved midterm history, not the active application stack.
- `backend/schema.sql`, `seed.py`, `seed.sql` and `tests/test_seed.py` remain the original fixture implementation.
- `docs/midterm/` preserves changed midterm documents; `docs/final-kit/` preserves the supplied kit.
- No runtime AI or external paid service is required. No simulated identity or unauthenticated provisioning endpoint.
- After full OIDC verification, first-time subjects automatically receive their own student profile and server-assigned demo residence/room. Returning profiles and requests are preserved. No manual linking or approval is required; never match by email or trust frontend IDs/roles. Staff assignment remains backend-only.
- No startup/build DDL. Replit Publish handles production schema diffs. Never run legacy Drizzle push against these tables.
- Deployment, real-account walkthrough, physical phone, peer feedback, video and final tag remain pending until actually performed.
