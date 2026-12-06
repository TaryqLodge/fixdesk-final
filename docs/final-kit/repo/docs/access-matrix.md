# Access matrix
| Action | Unauthenticated | Student | Staff |
|---|---|---|---|
| /health and /docs | Allowed | Allowed | Allowed |
| /me and categories | 401 | Own identity / categories | Own identity / categories |
| List/search requests | 401 | Own user_id only | Same residence only |
| Create request | 401 | Own account and room only | 403 |
| Request detail/history | 401 | Own only | Same residence only |
| Advance status | 401 | 403 (own), 404 (foreign) | Same residence, next stage only |
| Analytics, category settings, CSV | 401 | 403 | Own residence only |

Verify Supabase JWT on FastAPI, then map verified subject to local user. Reject unmapped identities (403); never trust frontend role, user_id, room_id or residence_id. Every database query scopes by authenticated identity/residence, including detail, history, counts, search and export. Out-of-scope request IDs return 404. No public signup or client-side direct table access; use restricted database credentials/server-only secrets, deny access via Supabase Data API or enable appropriate RLS. Staff access to residents' requests is intentional role authorization, not permission to see another residence. Use five demo identities: Student A1, Student A2, Student B1 and Staff A/B (five total); provision privately, map UUIDs, do not commit credentials. Test same-residence students separately and staff cross-residence isolation.
