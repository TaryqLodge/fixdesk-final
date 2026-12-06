# Fixdesk V2 API contract

The native-infrastructure revision uses Next.js in `frontend/`, FastAPI in `backend/`, Replit PostgreSQL and Replit OIDC. This supersedes the hosting/auth providers in the original final kit, not its security or testing requirements. The original prototype stays in `artifacts/fixdesk/`.

Browser calls use same-origin `/api` with credentials. No browser database access, local demo identity, unauthenticated provisioning endpoint or client-selected owner/room/role. All JSON mutations require `X-CSRF-Token` from `/api/me`. Login is a full redirect to `/api/login`; logout is POST `/api/logout`. The verified callback automatically creates missing student profiles with server-assigned demo residence/room and redirects to `/`; existing subjects retain their profile. Staff permissions remain backend-only. Use “Log in” and “Log out” in the UI.

## Routes and exact responses

- `GET /api/health`: public `{status:"ok", database:"connected"}`.
- `GET /api/me`: `{id:number,email:string,role:"student"|"staff",residence_id:number,residence_name:string,room_id:number|null,room_label:string|null,csrf_token:string}`. Missing/invalid session 401.
- `GET /api/categories`: array of `{id:number,name:string}`.
- `GET /api/requests?q=&status=&category_id=`: array of Request below, always scoped server-side.
- `POST /api/requests`: `{title,description,category_id:number}`; student only; returns Request (201).
- `GET /api/requests/{id}`: Request plus `history:History[]`. Out of scope 404.
- `DELETE /api/requests/{id}`: student may delete their own `Submitted` request; returns 204. Foreign IDs 404, staff 403, and already-started requests 409. Requires CSRF.
- `PATCH /api/requests/{id}/status`: `{status:"In progress"|"Resolved"|"Submitted"}`; staff only, next stage exactly. Returns Request with history. Conflict 409.
- `GET /api/analytics`: staff only `{submitted:number,in_progress:number,resolved:number,total:number,mean_resolution_hours:number|null}`.
- `GET /api/settings/categories`: staff only array `{category_id:number,name:string,default_priority:"low"|"normal"|"high"}`.
- `PATCH /api/settings/categories/{category_id}`: `{default_priority:"low"|"normal"|"high"}`; returns the updated setting. New requests only.
- `GET /api/exports/open.csv`: authenticated staff-only CSV attachment; same-origin download link.
- `POST /api/events`: `{name:"dashboard_view"|"request_detail_view",request_id?:number}`; own scope verified; returns `{recorded:true}`. Creation, transition, setting, export and deletion events are recorded server-side automatically.
- `/api/docs` and `/docs`: public interactive FastAPI documentation.

Request: `{id,user_id,category_id,title,description,status,created_at,priority,category,room_label,residence_id,late}`. `late:boolean` is unresolved UTC age >=48 hours. IDs numeric. `status` Submitted/In progress/Resolved, priority low/normal/high. Dates ISO UTC strings. No author email exposed in request results.

History: `{id,request_id,changed_by,old_status:string|null,new_status:string,changed_at:ISO-string}`.

Validation errors use FastAPI `{detail:[{loc:["body","title"],msg:"...",type:"..."}]}` with 422; other errors use `{detail:"human-readable message"}`. Title trims to 1–80, description trims to 1–500. Extra input fields are rejected. Do not retry mutations automatically.

## Frontend journeys

Preserve chosen midterm design and core journey. Login, student dashboard, create, confirmation, detail/history and staff queue. Staff queue also includes analytics, category default settings and scoped CSV (no new unrelated modules). Search/status/category filters, specific validation feedback, loading/error/empty states, mobile >=320px. Clear all user-scoped state on sign-out/401/403; refresh data on focus or finite polling so other sessions' updates appear. All data from FastAPI, no browser seed data or role switching.
