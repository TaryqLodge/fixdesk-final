# Publish Fixdesk through Replit

The user explicitly replaced the original Supabase/Vercel/Render requirement with native Replit infrastructure. No account at those providers is needed. This is a **server application**, not static publishing.

## Already configured

- Frontend service: production build `pnpm --filter @workspace/frontend run build`; run `pnpm --filter @workspace/frontend run start`.
- Backend service: build `uv sync --frozen`; run Uvicorn for `backend.main:app`, bound to the service `PORT`.
- Routes `/api`, `/docs`, `/health` go to FastAPI; other routes go to Next.js.
- Backend health check: `/api/health`.
- Runtime credentials: Replit-managed PostgreSQL `DATABASE_URL` and Replit OIDC client `REPL_ID`; no external provider key.
- No migrations, database seeding or provisioning run in production startup/build commands.

## User publishing steps

1. Confirm the new provider choice satisfies instructor requirements; the preserved kit named different providers. Confirm Option 1 approval and the actual LMS deadline.
2. In Replit's **Publish** tool use the configured server/Autoscale setup. Review both service commands, the resource estimate and account allowances. Existing Replit hosting/usage can carry charges; no extra paid service is introduced.
3. Review the development-to-production database schema diff. Replit applies that schema through Publish. Do not run the development migration tool against production. For the first publication, ensure the synthetic development fixtures are included using the database options shown by Publish; verify counts after publication rather than assuming them.
4. Ensure production receives the built-in database configuration and Replit Auth client context. Leave local-only `PUBLIC_ORIGIN` and `API_INTERNAL_URL` unset in Replit. They are only for local Docker/development. The runtime validates its callback host against Replit's supplied domain allowlist.
5. Click **Publish** yourself. Copy the actual resulting URL to README only after it exists. No live URL or completed publication is claimed yet.
6. On the live URL confirm `/api/health` says connected, `/docs` opens public interactive API documentation, and `/api/me` returns 401 before sign-in.
7. Have separate assessment identities sign in. Verified first-time subjects must receive their own student profile and a server-assigned demo residence/room without linking or approval. Returning identities, including authorized staff, must retain their profiles. Development profiles are data and do not automatically propagate to an existing production database.
8. Confirm Student A1 cannot retrieve Student A2 or B1 records through the screen, direct URL or API. Staff A cannot list/read/update residence B. Test creation, workflow conflicts, search, extras, sign-out and physical-phone layout.
9. Record the real live app/API URLs, demo video, actual account-isolation results and reviewer feedback. Only after user review and README completion create the final tag.

## Staff assignment (operator action only)

Student access requires no operator action. Staff permissions can only be assigned privately by a trusted backend/database operator after verifying the actual person and intended residence. An operator must update the local role and valid residence assignment together and clear the student room when granting staff. Never grant staff from a frontend role selector, identity claim or matching email. Existing authorized staff profiles are not changed by login.

## After publishing

Obtain the real production URL from Replit's deployment status; never treat a `.replit.dev` preview as the submitted URL. Re-publish future schema changes through the same Publish flow. Keep the final tagged version available until grading. No final tag, instructor invitation, live multi-account verification, or video has been fabricated.
