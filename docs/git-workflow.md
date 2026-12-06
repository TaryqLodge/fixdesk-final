# GitHub repositories and release evidence

## Separate repositories

- Final app: [TaryqLodge/fixdesk-final](https://github.com/TaryqLodge/fixdesk-final).
- Older midterm repo: [TaryqLodge/fix-desk](https://github.com/TaryqLodge/fix-desk). Its current Issues, open PR #7 and branch protection were left in place when the final repository was created.
- The final repo is a standalone root snapshot; its initial commit has no parent commit from the old repo. The old repo's original commit history remains separate.

## Final repository status

The complete final app, docs, tests, `docs/rubric-audit.md` and `.github/workflows/test.yml` are on `main`. Initial upload created the branch in an empty repository; it was not a force push. The source tree was verified against the 56-test, typecheck and Next.js build results recorded in `docs/test-results.md`.

Six Issues were created from `docs/backlog.md`:

| Ticket | Issue | State | Reason |
|---|---|---|---|
| 1 — PostgreSQL schema and fixtures | [#1](https://github.com/TaryqLodge/fixdesk-final/issues/1) | Closed | Development schema/fixture implementation complete. |
| 2 — Authentication and isolation | [#2](https://github.com/TaryqLodge/fixdesk-final/issues/2) | Open | Real-provider and live two-account acceptance remain. |
| 3 — Request API and workflow | [#3](https://github.com/TaryqLodge/fixdesk-final/issues/3) | Open | Live-provider acceptance remains. |
| 4 — Next.js UI | [#4](https://github.com/TaryqLodge/fixdesk-final/issues/4) | Open | Signed-in human and physical-phone checks remain. |
| 5 — Populated migration/extras | [#5](https://github.com/TaryqLodge/fixdesk-final/issues/5) | Open | Production scoped-account verification remains. |
| 6 — Release | [#6](https://github.com/TaryqLodge/fixdesk-final/issues/6) | Open | New-repository CI, reviewer access, real identity checks and remaining submission evidence are pending. |

The new repo's `main` is protected and `.github/workflows/test.yml` runs tests, typecheck and Next.js build on pull requests and pushes to `main`. New-repo run [47685660987](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685660987) succeeded on initial commit `80a994b` and verified all workflow steps. The old repo's CI result is separate and is not substituted for this run.

Final-repo [PR #7](https://github.com/TaryqLodge/fixdesk-final/pull/7) is open with a documentation-only update recording the new repo's CI result. It does not alter app behavior. PR check [47685989619](https://github.com/TaryqLodge/fixdesk-final/actions/runs/47685989619) passed on `dfb13d6`; one independent human approval remains pending. The old repo's separate [PR #7](https://github.com/TaryqLodge/fix-desk/pull/7) remains in the old repo and is not a review of the final repo.
