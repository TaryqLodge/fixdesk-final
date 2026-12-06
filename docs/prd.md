# Fixdesk V2 — Product Requirements

**CS102 final · Option 1 (approval to confirm).** The promise is to submit a room issue in under a minute and track it to resolution. The target of 4/5 unaided submissions in ≤60 seconds remains **unmeasured**, not a claimed result.

The user's current infrastructure instruction supersedes Supabase/Vercel/Render in the original final kit: use **Next.js in frontend/, FastAPI in backend/, Replit PostgreSQL, Replit Auth and Replit Publish**. Include runnable Dockerfiles/Compose for portability. Track application events directly in PostgreSQL. Original assignment materials remain in `docs/final-kit/`; the own midterm prototype/docs remain separately preserved.

## Functional scope

- Two residences, 60 rooms each, 120 students plus two staff, four categories and 100 seeded requests (50/residence), with 198 initial history rows.
- Real OIDC sign-in with automatic student profiles and server-assigned demo residence/room after verification. Preserve returning profiles and requests; no manual linking or approval. Staff assignment remains backend-only.
- Students list/search/filter only their own requests and view only their own history, even within the same residence.
- Students submit trimmed title 1–80, description 1–500, valid category. Owner, room, residence and Submitted status are server-derived.
- Students may delete only their own Submitted request; staff cannot delete requests. Existing request events remain retained and status history is removed with the request.
- Staff list/search/filter only their residence, and advance Submitted → In progress → Resolved, one stage exactly. No backwards, skip, repeat or final changes. Lock the request row and atomically write status, history and event.
- Cross-account detail/update IDs return 404; students cannot use staff actions.
- Unresolved age ≥48 hours is flagged using UTC timestamps.
- Staff residence-only analytics report actual creation-to-resolved-history elapsed time; category default priorities apply only to future requests; CSV includes only scoped open requests.
- Responsive login, student dashboard, create, confirmation, detail/history and staff queue, with loading, empty, error and specific validation states. Sign-out clears user UI and server session.

## API

Public `/health`, `/api/health`, `/docs` and `/api/docs`. Application endpoints under `/api`:

| Method/path | Behavior |
|---|---|
| GET /me, /categories | Verified local account / category reference data |
| GET /requests | q, status, category_id; server-scoped list |
| POST /requests | title, description, category_id; student only, 201 |
| GET /requests/{id} | Scoped detail/history |
| DELETE /requests/{id} | Owner-only deletion while Submitted; 204 |
| PATCH /requests/{id}/status | Scoped staff, exact next stage; invalid 409 |
| GET /analytics | Staff residence counts and mean resolution hours |
| GET /settings/categories | Staff residence category defaults |
| PATCH /settings/categories/{id} | Change default_priority low/normal/high |
| GET /exports/open.csv | Staff residence open requests |
| POST /events | Scoped dashboard/detail events, identity derived server-side |

See `api-contract.md` and the actual FastAPI `/api/openapi.json` for inputs/errors. API tests use real PostgreSQL rollback fixtures; real-person OAuth and physical-phone checks remain a separate requirement.

**Non-goals:** notifications, payment, booking, emergency dispatch, uploads, maps, chatbot, runtime AI, generated assets, extra paid services, unauthenticated provisioning or public staff-role selection.
