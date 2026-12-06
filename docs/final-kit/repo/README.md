# Fixdesk V2 — CS102 final
Option 1: student accommodation maintenance manager (instructor approval: pending confirmation).

Reuses own AI-assisted midterm design, planning and seed implementation. The final production implementation is pending in this starter kit. Synthetic fixtures only.

- Frontend URL: PENDING
- Backend URL /docs: PENDING
- Demo video (unlisted/public link): PENDING

## Existing seed check
From root, `python backend/seed.py` and `python -m unittest discover -s tests -v`. Eight seed tests passed locally on SQLite; this is not live API or PostgreSQL verification.

## Final setup and tests (complete after implementation)
Use `frontend/` (Next.js), `backend/` (FastAPI + migrations), PostgreSQL and Supabase Auth. Copy .env.example locally, fill secrets outside Git, install pinned dependencies, run versioned migrations and seed on a new demo database, provision demo auth identities and map subjects. Replace this paragraph with actual commands for fresh clone, local run and one complete automated test command once verified. Do not put test passwords here.

AI tools used: ChatGPT for planning, prototype and seed code; record Replit Agent usage after actual use. No runtime AI (see docs/ai-decision.md).

Unfinished: Next.js/FastAPI integration, PostgreSQL migration execution, real auth, final API tests, deployments, mobile check, real PR history and video. Update this list honestly before tagging.

See docs/prd.md, backlog.md, schema.md, access-matrix.md, ai-decision.md and build-log.md. Previous planning evidence in docs/midterm/.
