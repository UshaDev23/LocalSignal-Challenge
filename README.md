# LocalSignal — Hyperlocal Emergency Information Hub

A one-week student prototype for exploring nearby incidents and coordinating community resources. The sample map centres on Adyar, Chennai. **All seeded incidents, facilities, verification badges and offers are fictional examples. Never rely on this prototype for emergency decisions or navigation.**

## Run locally

Use Node.js 24 with npm. Open a terminal in the project directory.

```sh
npm ci
npm start
```

Open [LocalSignal](http://127.0.0.1:3000). On Windows use `npm.cmd` if PowerShell prevents npm scripts. Stop the foreground server with Ctrl+C. Set PORT to change the port. The server listens on the local computer only. Two browser windows using the same server can demonstrate shared updates.

## Technology choices

| Component | Technology and purpose |
| --- | --- |
| Client | HTML, CSS and browser JavaScript for responsive map and list views |
| Map | Leaflet 1.9 and standard OpenStreetMap street tiles for interactive local use. Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). No key, bulk downloads or offline prefetching. |
| Icons | Lucide served locally |
| Server | Node.js and Express 5 for static files and a JSON API |
| Storage | Local JSON file for posts and browser localStorage for settings and the last snapshot |
| PWA | Web manifest, SVG icon, service worker and Cache Storage |
| Alerts | Browser Notifications API with permission and 15-second polling |
| Route comparison | Public OSRM driving endpoint and Leaflet point-to-segment distance |
| Development | Playwright Core with installed Chrome and Prettier |

## Folder structure

```text
.
├── public/
│   ├── index.html            Page layout and controls
│   ├── style.css             Desktop and mobile styles
│   ├── app.js                Map, feed, forms, alerts, matching and routes
│   ├── sw.js                 Offline shell
│   ├── manifest.webmanifest  Install metadata
│   └── icon.svg              App icon
├── server.js                 Seed data, validation, duplicate checks and persistence
├── test.js                   Chrome smoke test on port 3101
├── package.json              Commands and dependencies
├── package-lock.json         Reproducible dependency versions
├── .gitignore                Excludes dependencies and local data
└── data.json                 Created on first write
```

## Five-minute demonstration

1. Select Flooding and open a marker. Inspect the source, age, verification and score. Choose All to restore the feed. On mobile use View reports.
2. Change the neighbourhood and radius under Nearby reports. Search by place or sort by distance. Distance is measured from the selected centre, independent of map panning.
3. Right-click a map point or pan to the desired location and select Report incident. Enter a title, location label and source. The coordinates determine placement. Text labels are not geocoded.
4. Open a second window and watch for the report within 15 seconds. Open the bell for nearby hazards. Desktop alerts require permission and an open app.
5. Open Help board and select the water request to see matching offers. Add an offer using the same resource. Matching compares opposite post types with identical resource categories across the entire board. No contact or dispatch workflow is included.
6. Under Routes choose a destination. The online router receives the area centre and destination coordinates. The app draws the first returned driving alternative that passes a roughly 150 m buffer check against active flooding, roadblock and Other pins. It cannot detect missing hazards, verify roads or guarantee a route. Public routing may be unavailable.
7. In a supporting browser use Install app or Add to Home Screen. After the first successful online visit the shell and last snapshot can reopen offline. Tiles, live updates, submissions and routing need connectivity. Offline markers may lack map context.

## Data and trust model

GET /api returns reports and board arrays. POST /api accepts JSON and returns the updated snapshot. Example report and offer bodies follow.

```json
{"title":"Water near junction","place":"Adyar","description":"Demo","type":0,"lat":13.006,"lng":80.256,"source":"Community"}
```

```json
{"kind":"Offer","resource":"Water","title":"10 bottles","place":"Adyar"}
```

Types 0–6 represent flooding, roadblocks, shelters, power, supplies, hospitals and other incidents. Reports disappear from active views after six hours. Untouched seed reports refresh on server restart for presentations. To reset, stop the server and rename data.json as a backup before restarting.

The server normalizes whitespace and merges unverified submissions of the same category and case-insensitive title within about 110 m and 30 minutes. It records the latest repeat separately and increments the count. The original timestamp still controls age, score and expiry. Similar incidents can merge incorrectly, and forwards outside the window can appear new. The illustrative score starts at 95 for verified examples and 40 otherwise, losing five points every 30 minutes down to zero. Repetition adds no points. Local verification badges are seeded. Hosted badges reflect workshop admin decisions. Scores are not probabilities.

## Tests

Run `node --test api.test.js` for API checks or `npm test` for both suites with Google Chrome installed and port 3101 free. The test starts an isolated in-memory server, checks filters, details, help matching, real API submission, mobile list and offline reload, then stops the server. It checks the map provider and visible attribution. Inspect street labels visually because providers can return error images. Manually check notification permissions, installation and third-party route results on the target device.

## One-week plan

| Day | Focus |
| --- | --- |
| 1 | Run locally, define the demonstration area and review the sample data |
| 2 | Test map categories, radius, search and mobile layout |
| 3 | Exercise reporting, duplicates and freshness across two windows |
| 4 | Test help matches and browser notifications |
| 5 | Review route limitations and offline behaviour |
| 6 | Run smoke tests and rehearse error cases |
| 7 | Record a backup demo and present the trade-offs |

## Before public use

Keep this project local. The local demo allows anonymous posts. The local JSON demo lacks moderation and shared database storage. Neither mode provides rate limiting or independent verification. Avoid sensitive details. Reports and board posts remain on disk and in browser snapshots. External tile requests reveal the viewed area.

Source selection is manual. AI extraction, automated social ingestion, background push, SMS and email are future work. Prioritize authorized feeds and human review, then add a geospatial database, audit history, expiry and resolution workflows, opt-in delivery, production map and routing services, and accessibility and field testing. Any future language model should suggest structured fields and possible duplicates for review. It should never assign verified status.


## Workshop submission

See [Codex Evidence Pack](EVIDENCE.md) for the lifecycle record, duplicate-forward demo and outstanding evidence. [AGENTS.md](AGENTS.md) describes contributor instructions. The API regression suite lives in api.test.js and the GitHub workflow in .github/workflows/checks.yml.

For the runnable source release extract the ZIP, open the extracted folder, run npm ci and npm start, then visit http://127.0.0.1:3000. Internet access is needed for package installation and online map services. To rebuild the archive from a reviewed commit run:

```sh
git archive --format=zip --output=LocalSignal-source.zip HEAD
```

## Phase 1 database preparation

Express defaults to local JSON when no database is configured. The first PostgreSQL migration is [core schema](supabase/migrations/20261222000100_core.sql). It groups reports under incidents and stores needs and offers together for matching. Run `node --test schema.test.js` to try it in a disposable PGlite database without an account. No existing data is uploaded.

For hosted setup create an empty LocalSignal project at https://supabase.com/dashboard. Keep the generated password private. In a new project the migration can be run once using SQL Editor. It creates a private localsignal schema with row-level security and no browser policies. Check the localsignal schema rather than public. The hosted LocalSignal schema was already created through SQL Editor. Do not rerun the migration there. Hosted mode requires the Auth configuration below.

## Enable hosted PostgreSQL

With Node 24, run npm ci after updating dependencies. In the project root create a private .env with LOCALSIGNAL_DATABASE_URL set to the complete Session pooler URI from Supabase Connect. Substitute the URL-encoded database password locally. Omit query parameters. The pg driver checks the TLS certificate. Keep this server-only, use a dedicated least-privilege database role before deployment and never commit the URI. Restart npm start. Without this variable the local demo remains active. Hosted mode starts empty and never imports data.json. Only use fictional test data.

The server uses the public Supabase Root 2021 CA in prod-ca-2021.crt for database connections only. Replace the entire password placeholder including both square brackets. The certificate expires 26 April 2031. See [Supabase TLS guidance](https://supabase.com/docs/guides/platform/ssl-enforcement).


## Phase 2 | Email registration and login

The offline-friendly local demo works without a Supabase account. For hosted mode configure a private .env file with the following settings, using the same project for Auth and PostgreSQL.

```dotenv
PORT=3082
LOCALSIGNAL_DATABASE_URL=your_session_pooler_uri
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

Enable email signups and confirmation in Supabase Authentication. Add http://127.0.0.1:3082/ to URL Configuration > Redirect URLs. Start with npm start and use that exact address. For a deployment, allow the exact HTTPS origin with a trailing slash. Only the publishable key and project URL reach the browser. Never substitute a secret or service role key.

Choose Log in, then New here? Create account. Use a password of at least eight characters. Open the confirmation email on the same computer. Return to Log in if the browser did not automatically sign in. Account shows the current email and offers local logout. The Supabase JavaScript SDK persists and refreshes the session. Use a private device and log out after testing.

Guests can browse the map and help board. The hosted API checks the bearer token with Supabase getUser and requires a confirmed email before accepting either type of post. Identity does not verify incident content. Post content is public. Contributor identities are private. Password recovery remains future work.

The server gate is in auth.js and the dialog and session logic in public/account.js. npm test includes auth.test.js for gate decisions and auth-browser.js on port 3102 for simulated mobile signup, confirmation prompt, login, reload and logout. These tests do not send email. A real inbox confirmation and signed-in write require separate live testing.

## Phase 3 | Profiles and ownership

For a fresh Supabase project apply [profiles](supabase/migrations/20261225000100_profiles.sql) once after the core migration. Both have already run on the workshop project. Restart the server after upgrades.

Log in and open Account. My profile saves an optional private display name and locality. My reports lists your individual submissions including repeats and help posts. A profile is created on first save or submission. Older posts remain anonymous. Removing the Auth user deletes the profile and leaves public submissions anonymous. GET and PUT /api/me use the confirmed session identity. Private details require a connection and are excluded from the offline snapshot.

## Phase 4 | Workshop moderation

On a new installation apply [moderation](supabase/migrations/20261225000200_moderation.sql) after profiles. It has already run on the workshop project. Only a database maintainer should add or remove a confirmed user ID in localsignal.admins. There is no self-service role assignment. Reopen Account after changing permissions.

Open Account → Admin dashboard. Choose Pending, Verified, Disputed or Resolved to see the count and submissions. Review the original and repeats before confirming Verify or Dispute. Only verified incidents can be resolved. Disputed incidents remain labelled on the public map. Resolved incidents leave the public feed. Active hosted incidents still merge matching repeats inside the original window, including after review.

Decisions and history are written together. Only admins can view reviewer IDs and decision times through the app. Deleting a reviewer account clears its ID from history. Sample decisions provide no emergency dispatch or safety guarantee.

## Phase 5 | Nearby alerts

Open the bell and choose Change area. Pick a neighbourhood or Use my location once. The latter asks for permission, rounds the location to three decimal places and uses it in memory until reload or an area change. Choosing Map centre explicitly saves the chosen centre on this browser. Map providers see the viewed area, route requests include coordinates and submitted pins are public.

In Preferences choose categories and a shared map and alert radius. Flooding, roadblocks, power and other hazards are selected initially. Preferences and read state are shared by users of this browser. Select an alert to read it or use Mark all read. The list shows the latest matching event per incident in the past six hours. A review time does not change incident freshness. The public API includes recent status updates without reviewer IDs.

Browser notifications are optional and may show titles and places on the lock screen. The app checks every 15 seconds while open. Background tabs may be throttled and intermediate decisions between checks can be missed. There is no closed-app push or emergency delivery guarantee. Offline alerts reflect the last snapshot.

## Phase 6 | Release rehearsal

See [the private rehearsal and rollback guide](DEPLOYMENT.md). The startup message identifies the address and storage mode. GET /api/ready checks database schema access in hosted mode. Production requires hosted storage and Auth with test flags unset. Saved local reports keep their timestamps across restarts.

## Restricted Render preview

Use the [staging guide](DEPLOYMENT.md#render-private-workshop-preview) and [Render Blueprint](render.yaml) from the repository. Default development remains loopback only. Use the repository for staging builds. The earlier Phase 6 archive predates the password gate.

## Judging link

Open /demo without signing in. The fictional Adyar scenario is frozen at 10:00 IST on 10 January 2026 and never reads the workshop database. Select Repeat example to compare the original 09:24 report with a 09:51 forward. The score uses the original age. The private app at / retains its workshop password and six-hour filter.
