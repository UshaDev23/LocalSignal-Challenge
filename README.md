# LocalSignal

[Open the public map](https://localsignal-preview-rrex.onrender.com/) · [Codex evidence pack](EVIDENCE.md) · [Contributor instructions](AGENTS.md) · [Automated checks](.github/workflows/checks.yml)

A message says a road is blocked. Twenty minutes later, someone forwards the same message. Did anyone see the road again?

LocalSignal keeps the original observation and later submissions separate. The map shows when the incident was first reported, how often it was repeated and whether an administrator has reviewed it. The initial view covers Adyar, Chennai.

**Workshop prototype.** The public map can contain unverified community reports. Sample incidents are confined to isolated tests. An empty map does not establish safety. LocalSignal provides no emergency dispatch, guaranteed alerts or safe navigation.

This repository contains the email-anonymized challenge history. The live deployment uses the same application code from a separate private repository.

## Try it as a judge

1. [Open LocalSignal](https://localsignal-preview-rrex.onrender.com/) in a signed-out browser. No workshop password is required. On mobile, choose **View reports**.
2. Change the area or radius, explore **Help board** or open the bell to see alert preferences. The map shows nearby incidents less than six hours old. A new installation or quiet area can be empty.
3. Choose **Report incident** to see the sign-in requirement. You can close the dialog. Please keep fictional test submissions off the public map.
4. To see the duplicate rule in action even with an empty map, run the focused test below. [Read the assertions](api.test.js) or [inspect the public GitHub Actions checks](https://github.com/UshaDev23/LocalSignal-Challenge/actions/workflows/checks.yml).

## Run a clean copy

Use Node.js 24 with npm. Run these commands from a terminal with Git installed, or download and extract the source and start at `npm ci` in the extracted directory.

```sh
git clone https://github.com/UshaDev23/LocalSignal-Challenge.git
cd LocalSignal-Challenge
npm ci
npm start
```

Open [the local map](http://127.0.0.1:3000/) and leave the terminal running. The startup message shows the actual URL if PORT is set. Press Ctrl+C to stop it. If PowerShell blocks npm scripts, use `npm.cmd`.

A clean checkout without a .env file opens an empty, read-only map. No database or API key is needed for this path. Internet access is required to install packages and load street tiles. For posting, use a separate Supabase project as described below.

## Reproduce the central claim

Run in the project folder. The test creates isolated reports and closes its own loopback server.

```sh
node --test --test-name-pattern="a repeated forward" api.test.js
```

The test submits a report with a client-supplied verification flag, adds an unrelated incident, then forwards the first report with different spacing, capitalization and source. It checks that both copies point to one incident with two submissions. The first timestamp stays unchanged, the repeat has its own timestamp and the incident remains unverified.

| Check | Command | Requirements |
| --- | --- | --- |
| API validation, release checks and freshness | `node --test api.test.js` | Node 24 and locked dependencies |
| PostgreSQL schema, ownership and moderation | `node --test schema.test.js` | Disposable PGlite database |
| Authentication decisions | `node --test auth.test.js` | Simulated account lookup |
| All checks plus browser flows | `npm test` | Google Chrome installed, ports 3101 and 3102 free |

The full suite runs 12 Node tests and two Chrome scripts. The browser scripts start isolated servers and simulate identity, location and notification delivery. They do not send signup emails or submit to the hosted project. Keep test flags unset when starting the public app.

## How reports move through the system

| Step | Implementation |
| --- | --- |
| Browse | [Leaflet client](public/app.js) reads the public feed every 15 seconds. [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) provide street context. |
| Submit | [Supabase authentication](auth.js) checks the bearer token and email confirmation. [Express](server.js) validates input. The server assigns ownership and timestamps. |
| Merge | [PostgreSQL storage](postgres.js) groups submissions under active public incidents with the same category and normalized case-insensitive title, within approximately 110 metres and 30 minutes of the first report. |
| Review | [Moderation](moderation.js) records an administrator's decision and audit entry together. Pending incidents can be verified or disputed. Verified incidents can be resolved. Resolved incidents leave the active feed. |
| Notify | [Alerts](public/alerts.js) filter by category and radius. A repeat alone triggers no new alert. [The service worker](public/sw.js) caches the application shell. |

The score is illustrative. It starts at 95 for verified incidents or 40 otherwise and falls by five every 30 minutes to a floor of zero. Repetition adds no points. Similar incidents can merge incorrectly. A paraphrase, distant report or later observation outside the window can create another incident.

## Enable authenticated posting on a separate installation

1. Create a fresh Supabase project. In the SQL Editor apply the migrations once, in order. [Core tables](supabase/migrations/20261222000100_core.sql) → [profiles](supabase/migrations/20261225000100_profiles.sql) → [moderation](supabase/migrations/20261225000200_moderation.sql) → [public feed](supabase/migrations/20261226000100_public_feed.sql). The application tables live in the `localsignal` schema.
2. Enable email signup and confirmation. Allow `http://127.0.0.1:3082/` as a redirect URL. For hosted use add the exact HTTPS root with a trailing slash.
3. Create an untracked .env file in the project root. Replace all placeholders with settings from the same project. Use the session pooler URI with a URL-encoded password and no query string. The server verifies TLS using the bundled public Supabase CA certificate.

```dotenv
PORT=3082
LOCALSIGNAL_DATABASE_URL=your_session_pooler_uri
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

4. Restart with `npm start`. Open [the configured local URL](http://127.0.0.1:3082/). Choose **Log in → New here? Create account**, confirm the email and sign in. Only a database maintainer should grant administrator access by adding a confirmed account ID to `localsignal.admins`.
5. For Render configuration, readiness checks and rollback, see [DEPLOYMENT.md](DEPLOYMENT.md) and [render.yaml](render.yaml). Never publish the database URI or use a secret key in the browser.

## Privacy and limitations

- Report pins, place names, descriptions and help posts are public. Avoid personal information. The public feed excludes contributor IDs, profile fields, moderation history and earlier private workshop records.
- Optional device location is rounded and used in memory. Choosing the map centre explicitly saves that centre in the browser. Map providers see the area viewed. Route comparisons send endpoints to OSRM and can miss hazards.
- The browser retains the last public snapshot, preferences and read state. Offline information can be stale. Map tiles, routing and new submissions need connectivity. Notifications require permission and an open app.
- This is a solo prototype. Public traffic controls, field validation, physical-device testing and an independent security assessment remain future work.
