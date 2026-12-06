# Publishing Fixdesk

## Lowest-overhead suitable option

Use **Static publishing**, not Autoscale or Reserved VM: Fixdesk runs entirely in the browser and needs no server, database, API key or paid integration.

Replit's official publishing documentation checked during this build says static hosting is free, with outbound transfer billed at **$0.05/GB**. Check the estimate in Publishing before confirming; account allowances and prices may change.

Sources:
- https://docs.replit.com/features/publishing/deployment-types
- https://docs.replit.com/billing/deployment-pricing

## Steps

1. Open **Publish** in Replit and review the Static configuration.
2. Build command: `pnpm --filter @workspace/fixdesk run build`
3. Public directory: `artifacts/fixdesk/dist/public`
4. The Fixdesk service is already configured for static output and an index fallback. No API server needs publishing for this prototype.
5. Review the publishing estimate, then click **Publish**. The live URL is provided only after publishing.
6. Share the root URL for the dashboard. Append `?variant=a`, `?variant=b` or `?variant=c` to compare layouts.

For a manual shell build, use `PORT=25099 BASE_PATH=/ pnpm --filter @workspace/fixdesk run build`. Publishing supplies those values from the service configuration.

## Important demo limitations

- Identity switching is simulated and is **not authentication or security**.
- Data is saved only to localStorage in the same browser/profile and origin. Student and staff views in that browser share updates; another device or the published origin has its own data.
- Seed users are synthetic. Do not enter sensitive personal information.
- Clearing browser storage removes locally added requests and status updates. Publishing does not transfer preview-local requests.
- Peer-review evidence remains pending until a real reviewer supplies feedback.
