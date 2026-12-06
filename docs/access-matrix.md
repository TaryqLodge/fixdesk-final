# Current access matrix

| Action | Anonymous | Student | Staff |
|---|---|---|---|
| Health and API docs | Allowed | Allowed | Allowed |
| Identity and categories | 401 | Verified identity/categories | Verified identity/categories |
| List/search requests | 401 | Own user ID only | Assigned residence only |
| Create request | 401 | Own account/room; Submitted | 403 |
| Detail/history | 401 | Own request only | Assigned residence |
| Delete request | 401 | Own Submitted request only | 403 |
| Advance status | 401 | 403 for own; 404 for others | Assigned residence, next stage exactly |
| Analytics/settings/CSV | 401 | 403 | Assigned residence only |
| Dashboard/detail events | 401 | Own identity and own request | Own identity and residence-scoped request |
| Create first student profile | Not allowed | Automatic after verified first login | Existing profile retained |
| Assign staff permissions | No public endpoint | No public endpoint | No public endpoint |

After all OIDC checks pass, a first-time subject automatically receives a new student profile and a backend-assigned demo residence/room. Returning subjects retain their profile and requests, including existing assessment and staff accounts. No manual linking or approval is required. Staff permissions require a trusted backend/database operator. FastAPI never trusts frontend or token-claim role, residence or room choices; extra create fields are rejected. Every detail/update request is scoped before accessing its history or performing a staff action.

Students may delete only their own unstarted (`Submitted`) request. An out-of-scope request remains 404, in-progress/resolved requests return 409, and staff deletion returns 403. A deletion event is retained; request status-history rows are removed with the deleted request.

Subjects are unique opaque Replit identity strings. Session lookup also checks that its subject still matches the mapped local user, revoking access on remap. Browser access is through FastAPI only; database credentials remain server-side. CSRF is required for authenticated writes; CSV GET is scope-protected and formula-safe.
