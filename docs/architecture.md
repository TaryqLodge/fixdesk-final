# Fixdesk V2 architecture

```text
Browser → Replit path router
  /, /login, /new, /submitted/:id, /requests/:id, /staff → Next.js (frontend/)
  /api/*, /docs, /health → Python FastAPI (backend/)
                              │
             Replit OIDC ← login/callback (PKCE + state + nonce)
                              │ signed identity verification
                              ▼
                 Replit PostgreSQL (server credentials only)
                 - Six core related seed tables
                 - Unique verified subject-to-user mapping; automatic first-login students
                 - Hashed sessions and expiring one-use OIDC state
                 - Residence/category defaults
                 - Identity-scoped event records
```

All authorization is in FastAPI: students are scoped by verified local user ID, staff by the local residence assignment. The browser cannot select a trusted role/residence/room/owner. Out-of-scope IDs are 404. Status changes lock the row and commit status/history/event together **before** a successful response.

The browser never receives the PostgreSQL connection string or OIDC token. Session cookies are HTTP-only, secure on Replit, SameSite=Lax; writes require the session CSRF token. Session identity is rechecked on window focus, and request data refreshes on focus/finite polling. No runtime state is stored in process memory except cached public OIDC configuration/JWKS.

Replit Publish runs production Next.js and Uvicorn services. Database schema synchronization is the Publish flow, not startup-time SQL. Docker Compose provides local PostgreSQL plus the same two runtime processes on an isolated network; only the frontend is exposed.

`architecture.svg` remains the **original midterm sketch**, not a claim about the final infrastructure. The old Vite/Express source is retained but not used by active Fixdesk services.

See [`database-schema.md`](database-schema.md) for the current PostgreSQL ER diagram, verified against `information_schema` and the versioned migrations.
