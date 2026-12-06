# GitHub status and reconciliation evidence

The existing target is `TaryqLodge/fix-desk` (public, default branch `main`). Its original GitHub history was fetched and preserved. A separate `submission/fixdesk-academic` branch was built from the tested local release, then a two-parent merge commit recorded both histories. The candidate tree contains every path from the original GitHub `main`; the remote branch itself was not rewritten. No force push was used.

The branch was pushed and [PR #7](https://github.com/TaryqLodge/fix-desk/pull/7) is open. It contains the final code, docs, tests, `docs/rubric-audit.md`, and `.github/workflows/test.yml`. Local verification: `pnpm test` (56 passed), `pnpm run typecheck`, and the Next.js production build all passed. GitHub Actions run [47683978077](https://github.com/TaryqLodge/fix-desk/actions/runs/47683978077) passed for commit `233705e`; the evidence update following that run is documentation-only. One independent human approval remains outstanding; the PR is not merged.

Six Issues were created from `docs/backlog.md`:

| Ticket | Issue | State | Reason |
|---|---|---|---|
| 1 — PostgreSQL schema and fixtures | [#1](https://github.com/TaryqLodge/fix-desk/issues/1) | Closed | Development schema/fixture implementation complete; no remaining work listed for this ticket. |
| 2 — Authentication and isolation | [#2](https://github.com/TaryqLodge/fix-desk/issues/2) | Open | Real-provider and live two-account acceptance remain. |
| 3 — Request API and workflow | [#3](https://github.com/TaryqLodge/fix-desk/issues/3) | Open | Live-provider acceptance remains. |
| 4 — Next.js UI | [#4](https://github.com/TaryqLodge/fix-desk/issues/4) | Open | Signed-in human and physical-phone checks remain. |
| 5 — Populated migration/extras | [#5](https://github.com/TaryqLodge/fix-desk/issues/5) | Open | Production scoped-account verification remains. |
| 6 — Release | [#6](https://github.com/TaryqLodge/fix-desk/issues/6) | Open | PR review/merge, working deployment, real identity checks, and remaining submission evidence are pending. |

GitHub reports `main` protected. The protection requires a pull request, one approving review, and the `test` status check; it enforces protection for administrators and disallows force pushes and branch deletion. `.github/workflows/test.yml` runs tests, typecheck and Next.js build on pull requests and pushes to `main`. The `test` check passed on the code candidate; later commits only update evidence docs.

The branch `backup/pre-finalize-ticket6` keeps the original local release commit available. Local ticket branches are work history, not claims that corresponding pull requests existed.

No review, merge, real-user acceptance, successful public deployment, or final tag is claimed. Do not merge PR #7 until its check passes and an independent human review is recorded.
