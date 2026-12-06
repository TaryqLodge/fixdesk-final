# Fixdesk — Product Requirements Document
**CS102 · Mid assignment · Option 1 concept · Draft for approval**

**User:** Students living in managed accommodation and the staff who handle maintenance.

**Problem:** Room issues are reported in chats or verbally. Students cannot tell whether anyone has acted and staff lose track of open work.

**Promise:** Report an issue in under one minute and see its progress in one place.

**Success metric (target, not measured):** At least 4 of 5 test users submit a valid request in 60 seconds without assistance; all tested cross-account API requests are denied.

**Scope:** Student sign-in, create/list/search/filter own requests, view status history; staff list/search/filter requests for their residence, start work and resolve; four issue categories; status updates recorded atomically. Title 1–80 characters and description 1–500 after trimming; category must exist. Room is derived from authenticated student, never supplied by the client. Status: Submitted → In progress → Resolved; only staff may advance one step and no edits after resolution. Other-account detail/update returns 404. Two residences, 60 rooms each and 50 synthetic requests each. Responsive student and staff views with loading, empty and error states.

**Non-goals:** Real messaging, contractor booking, payments, emergency dispatch, attachments, AI chatbot, maps, automatic priority prediction. No production student data.

**Final-assignment extras (later):** Resolution-time analytics, residence category priority settings, CSV export of open work.

**API contract (planned; all except health require verified auth):**

| Method/path | Input | Output / rule |
|---|---|---|
| GET /health | None | 200 service status |
| GET /me | Token | 200 current role and residence |
| GET /categories | None | 200 categories |
| GET /requests | q, status | 200 scoped list |
| POST /requests | title, category_id, description | 201 own Submitted request; 422 invalid; staff 403 |
| GET /requests/{id} | ID | 200 scoped detail/history; 404 otherwise |
| PATCH /requests/{id}/status | status | 200 valid staff advance; 409 invalid; 403 student; 404 out of scope |

**Stack:** Next.js, FastAPI, PostgreSQL and Supabase Auth; frontend Vercel, backend Render. Midterm prototype uses static HTML/CSS/JS and simulated state only. No runtime AI: the workflow is deterministic.
