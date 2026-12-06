# Fixdesk V2 — one-page PRD
**CS102 final · Option 1 (approval to confirm)**

**User:** Students in managed accommodation and residence maintenance staff.
**Problem:** Room faults reported through chats or verbally get lost, and students cannot see progress.
**Promise:** Submit an issue in under a minute and track it until resolved.
**Success metric (target):** 4/5 test users submit a valid request unaided in ≤60 seconds; 100% of tested unauthorized access attempts denied. Results pending actual tests.

**Scope:** Two residences, 60 rooms each, 120 students and two staff, 100 synthetic requests (50/residence), four categories (HVAC, Plumbing, Electrical, Internet). Students sign in, create and search/filter own requests and view history. Staff see only their assigned residence and advance Submitted → In progress → Resolved, one step at a time; all changes logged. No edits or transitions after resolution. Title 1–80 and description 1–500 characters after trimming; valid category required. Room, role and residence derived on the server. Unresolved issues older than 48 hours flagged. Responsive UI with loading, empty and error states.

**Extras:** Residence-specific resolution analytics (counts and average resolution time); staff-controlled default priority per category for future requests; CSV export of open requests scoped to staff residence.
**Non-goals:** Real notifications, contractor booking, payment, emergency dispatch, attachments, maps, chatbot, public registration or runtime AI. Synthetic data only.

| Method/path | Input / result |
|---|---|
| GET /health | Public health |
| GET /me, /categories | Current user and categories |
| GET /requests | q, status, category_id; scoped list |
| POST /requests | title, description, category_id; student only, 201 |
| GET /requests/{id} | Scoped detail and history; 404 otherwise |
| PATCH /requests/{id}/status | status; staff only; invalid move 409 |
| GET /analytics | Scoped counts, mean resolution hours; staff only |
| GET/PATCH /settings/categories[/{id}] | Staff residence settings; priority low/normal/high |
| GET /exports/open.csv | Staff residence open requests only |

All routes except health and API docs require verified authentication. Next.js frontend (Vercel), FastAPI backend (Render or Vercel), PostgreSQL and Supabase Auth. Reuse own midterm prototype, schema and seed data.
