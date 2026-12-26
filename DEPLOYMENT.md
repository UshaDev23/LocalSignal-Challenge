# LocalSignal workshop deployment

The workshop uses fictional data. Keep the demo warning visible. No dispatch, route assurance or emergency service is provided. Public release requires owner approval.

## Private rehearsal

1. Use Node 24. Run `npm ci` and `npm audit --omit=dev`. On a machine with Chrome installed run `npm test` with DEMO_TEST=1 in a separate test terminal. Use a clean terminal without test flags for the server.
2. For a fresh private staging Supabase project, apply the three SQL migrations in filename order. Skip migrations already applied to the workshop database. Enable confirmed email login. Add the exact HTTPS callback origin with trailing slash to the Auth redirect allowlist. Use fictional data only.
3. Supply NODE_ENV=production, PORT=3082, LOCALSIGNAL_DATABASE_URL (session pooler URI without query parameters), SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY through the host secret manager. Use the same project for Auth and storage. Restrict the server database role to required access and test it with row-level security enabled. Keep prod-ca-2021.crt beside postgres.js. Never publish the connection string or use a service key in the browser.
4. Install runtime packages with `npm ci --omit=dev` and run `npm start` from the extracted directory. The process listens on 127.0.0.1 only. For private staging use a same-host HTTPS reverse proxy with restricted access. Forward requests to 127.0.0.1:3082. Do not expose the project directory or cache API and Auth responses. Use a host that supports this loopback topology.
5. Check GET /api/ready returns 200, ready true and storage postgres. This checks schema access only. Confirm GET /api works and signed-out /api/me and /api/me/admin return 401. Test confirmed sign-in, private profile, a fictional report and a repeat inside 30 minutes. Confirm unchanged original time and score, a single incident and two submissions. Verify a regular account cannot moderate. Review a fictional incident as the designated admin. Check map labels, attribution, alert preferences, permission denial and offline reload on a physical phone.

## Before public release

Obtain owner approval. Configure and test proxy rate limits on writes and Auth traffic, request logging without tokens or private content, database backups and restoration, and monitoring. Review retention of public submissions and browser snapshots. Confirm provider capacity and terms for map and routing traffic. Browser alerts require an open app. The public feed is unpaginated and polls every 15 seconds. Load testing and a dedicated security assessment remain outstanding.

## Rollback

Retain the previous application package and database backup before changes. If readiness fails or account isolation fails, close staging access, restore the previous compatible build and restart. Phase 6 adds no migration. Keep existing data intact. Recheck readiness, access controls and the cached app after closing old tabs. Restore database backups only through a separately approved recovery plan.

## Render private workshop preview

Use the checked-in render.yaml Blueprint from main. Give the Render GitHub integration access to this private repository only. Select the free plan. Keep automatic deployment off and check GitHub Actions before manual deployment. Render supplies PORT. Only restricted staging mode binds to 0.0.0.0. Do not set DEMO_TEST or AUTH_TEST. Supply the three Supabase values from the private environment via Render's secret fields. Use a separate staging database for independent rehearsals. If using the workshop project, writes affect the existing dataset.

Render generates STAGING_PASSWORD. Retrieve it privately in the service environment. Open the HTTPS URL, enter the workshop password and then sign in with the usual confirmed account. The password protects the preview separately from Supabase roles. Add the actual HTTPS root with trailing slash to Supabase Auth redirect URLs before email confirmation tests. Keep the loopback callback. Do not add credentials to a URL, screenshot, ticket or commit.

Check /healthz for a minimal database response. Without the workshop cookie /api and /index.html must return 401. After entering the password, /api/ready should report postgres and /api/me/admin should still require admin authentication. The preview has a publicly reachable login page. It is not a private network. Sessions expire after eight hours or a process restart. Use a private browser profile because the browser can retain the offline snapshot and login. Rotate the password and restart the service to revoke access. Suspend the service when the workshop ends.
