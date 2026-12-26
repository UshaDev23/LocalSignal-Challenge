# LocalSignal | Codex Evidence Pack

Draft for the workshop competition. The intermediate stage names are provisional until checked against the organizer's guide. This is a retrospective from actual work in the project conversation. No interviews, field deployment or live emergency data are claimed.

## Competition dates and checklist

Workshop attended 5 December 2026, as supplied by the builder. The [GeeksforGeeks challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code) states one month from attendance. The calendar-month calculation gives 5 January 2027. No cutoff time or time zone is published there. Aim to submit by 3 January 2027 IST. The [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) required sign-in during review. Additional fields remain unchecked.

- By 29 December, finish the seven-day sprint. Test whether users distinguish an original report from a repeat and record the results.
- By 1 January, review the public Git history and AGENTS.md, verify the six intermediate stage labels against workshop materials and attach actual session evidence for models and effort.
- By 3 January, check the public repository and release links in a signed-out window, then submit the solo entry and save confirmation.

The source ZIP was extracted to a fresh directory on 22 December 2026. npm ci succeeded, all three API tests passed and the Chrome smoke test passed. The archive still needs a public download link.

## Short demonstration

Enter a fictional report called "Water across crossing" at the map centre. Submit it again at the same point with WhatsApp selected. Open the result. Expect one unverified pin, two submissions, the original time and a separate last-repeat time. Show how the API test checks this without waiting for a real emergency. Then show a water request and the matching offer.

## Lifecycle evidence

| Working stage | What happened | Inspect or reproduce |
| --- | --- | --- |
| 1 Understand | The builder described stale and contradictory reports across forwards, news and calls. A resident needs to distinguish a new observation from a repeated claim. | Original problem statement in workshop chat. Real-world frequency remains unmeasured. |
| 2 Define | Chose a single demo neighbourhood and a measurable invariant. Repeating an identical report nearby within 30 minutes must preserve its age and unverified status. | README trust model and api.test.js |
| 3 Plan | Scoped the first week around manual entry, shared storage, a map and a help board. Deferred automated ingestion and identity checks. | README seven-day plan, recorded with the MVP |
| 4 Design | Local Node API owns validation and time. Browser views share one snapshot. A 15-second poll trades latency for simple deployment. | server.js, public/app.js and public/sw.js |
| 5 Build | Codex generated the initial local application, tests and docs from the builder's brief. | ccf41c2 captures the existing MVP as one baseline. No earlier Git history existed. |
| 6 Test | Chrome caught Flooding leaving 12 rows instead of 2. Corrected the button handler before baseline. Added three API tests after baseline. | test.js and api.test.js. Run npm test. |
| 7 Review and release | Code review found that duplicate handling overwrote time. The first regression run failed with a 17 ms change. After separating lastRepeat and returning reportId, all three tests and Chrome passed. | git show 2e1e098. Local source release requires Node and npm. Public publication pending. |
| 8 Automate | Added a GitHub Actions job to install locked dependencies and run both suites on pushes and pull requests. | .github/workflows/checks.yml. Local commands passed. Hosted run pending. |

## Codex use and model record

| Session goal | Capability and reason | Model and effort record | Result |
| --- | --- | --- | --- |
| Build a one-week MVP and README | Workspace inspection, code generation, npm and browser automation to verify an end-to-end interaction | Codex, exact model selection and effort unrecorded | Baseline commit and Chrome assertions |
| Adapt the project to the competition | Git review, regression testing, source edits and test automation to substantiate a trust claim | Codex, exact model selection and effort unrecorded | Duplicate fix, automated checks and submission materials |

Use the actual session history or model selector evidence to fill gaps if available. The application itself does not call an AI model. No model comparison, token saving or deliberate historical effort choice is claimed.

For future sessions record the selected model and effort before starting. Use a low effort setting for straightforward copy or fixture edits, medium for bounded implementation and higher effort for ambiguous trust or failure-mode reviews when available. Record why any escalation was necessary and what changed. Keep a redacted screenshot or transcript excerpt for each significant decision.

| Date | Stage | Prompt goal | Model | Effort and reason | Builder accepted or rejected and why | Test or artifact | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pending | | | | | | | |

## Remaining submission checks

- Check the signed-in form for cutoff details, stage labels and evidence format.
- Add the builder's own explanation of the annoying situation, choices and trade-offs. Capture consented, anonymized usability feedback if available.
- Try to falsify the demo with a paraphrased forward. Exact title matching misses it. Record this limitation and any change measured against a small labelled dataset.
- Publish the reviewed repository, verify a green hosted check and attach the runnable source ZIP. Record the public URLs and a short demo video if permitted.


## 22 December | Database preparation

The builder has no Supabase account yet. Codex prepared a SQL migration and ran it against in-memory PostgreSQL via PGlite. This tests constraints and a denied visitor read before provisioning. Separate report rows preserve incident freshness. Three existing API tests and one schema test passed. No hosted project, data transfer or live integration is claimed. Model selection and reasoning effort unrecorded. Find this change with git log -- schema.test.js.

## Hosted schema and storage adapter

Following project creation, Codex applied the schema through Supabase SQL Editor. pg_tables returned help_posts, incident_reports and incidents with rowsecurity true. No fixtures uploaded. The optional pg adapter passed local PGlite checks for duplicate submissions and help posts. Hosted Express connectivity awaits private configuration. Model and effort unrecorded. See git log -- postgres.js.

## Hosted read verification

The builder configured the private connection. Codex diagnosed the TLS trust chain and URI placeholder formatting. The pg pool now trusts the public Supabase CA locally with certificate verification enabled. A fresh Express instance returned HTTP 200 for GET /api and matched the direct hosted read with zero reports and zero help posts. No hosted writes tested. The first temporary probe had a Windows Node shutdown assertion after reading. The subsequent check closed the standalone pool normally. Model and effort unrecorded.

## Phase 2 | Supabase Auth

Builder request — add registration and login. Codex checked the dashboard, allowed the local return URL, integrated the official client and added a server check. Public reading preserves access to emergency information. Confirmed accounts are required for hosted writes. Live checks returned 200 from Auth settings and GET /api and 401 on a guest POST. Chrome with simulated responses covered password mismatch, confirmation instructions, login, persistent session and logout. The initial browser test raced server startup, so both browser tests now wait for a listening event. No signup emails or hosted test posts were sent. Model and effort unrecorded. See git log -- auth.js.

## Hosted workshop samples

The owner approved adding fictional examples to the empty hosted database so the map and board could demonstrate duplicate handling. Instead of importing local files, Codex (GPT-6, effort unavailable) used one transaction and the existing PostgreSQL insert logic. A repeated forward could mislead viewers about freshness. The waterlogging sample retained its original time 12 minutes before the simulated repeat and remained unverified. GET /api returned 200 with four incidents, five reports and four board posts. All titles carried [Demo]. Browser rendering was not checked. No commit created.

## Signed-in report test

The owner requested registration, login and submission testing. A form could open while omitting the token on submit. Codex (GPT-6, effort unavailable) extended the mobile Chrome test with simulated Supabase identity checks instead of sending mail or using personal credentials. Node 24 npm ci and DEMO_TEST=1 npm test passed all six checks and both Chrome flows, including offline reload and reading back an unverified signed-in report. Live settings showed email signup with confirmation and a guest POST returned 401. A real confirmed account and hosted submission remain untested. No commit created.

## Phase 3 | Profiles and ownership

The owner approved private profiles and personal history. Codex (GPT-6, effort unavailable) linked individual submissions instead of assigning a shared incident to one contributor. The server uses the confirmed identity to prevent owner impersonation. Profiles are created on first save or post. The hosted migration preserved five anonymous reports and four anonymous help posts. Node 24, npm ci and DEMO_TEST=1 npm test passed seven tests and both Chrome flows including mobile and offline. Two simulated identities shared an incident with separate histories. Chrome used simulated Auth and profile responses. After restart, guest GET and PUT /api/me returned 401 and the public feed returned 200 without owner IDs. Real account writes remain untested. No commit created.

## Phase 4 | Admin moderation

The owner requested an admin dashboard, review decisions and history with one administrator for checks. Codex (GPT-6, effort unavailable) used a database allowlist instead of editable profile roles. A reviewed incident could appear fresh when forwarded. The hosted merge now includes active reviewed incidents without changing their decision or age. The migration was applied and the loopback server restarted. No hosted decisions were made.

Node 24 and locked dependencies from npm ci. DEMO_TEST=1 npm test passed eight tests and both Chrome flows, including mobile review with simulated responses and offline map reload. A separate isolated PGlite HTTP check with fixture identities returned 403 for a regular user, 400 for an illegal transition, 204 for verification and 409 for stale review. Live guest GET and POST returned 401 and the public feed returned five incidents without history. Signed-in hosted moderation remains untested. No commit created.
The owner confirmed granting admin access to the only email-confirmed account. The hosted role check passed and the admin count was one. No identity was recorded here.

## Street map repair

The owner reported API key warnings instead of streets. Codex (GPT-6, effort unavailable) reproduced CARTO warning images counted as loaded tiles and chose standard OpenStreetMap for the local workshop over adding a CARTO key. Chrome visual inspection showed the Adyar River, roads, neighbourhoods and incident pins after the change. Cache version 6 retains the demo warning during tile failures. Node 24 with npm ci dependencies and DEMO_TEST=1 npm test passed eight automated checks and both Chrome flows including mobile and offline reload. No commit created.

## Phase 5 | Nearby alerts

The owner approved optional GPS, preferences, notification history and review alerts. Codex (GPT-6, effort unavailable) extended existing polling instead of collecting location subscriptions or adding a push service. A repeat could appear fresh if keyed by submission time. The bell uses incident ID, event type and original or review time, with the latest event per incident. GPS use is optional and the rounded point stays in memory by default.

Node 24, npm ci and DEMO_TEST=1 npm test passed eight automated checks and both Chrome flows. Mobile Chrome used simulated GPS, granted permissions and intercepted notification delivery. One report, verification and resolution produced three notices total. Repeats, distant reports and excluded categories added none. Offline reload passed. The live loopback API returned 200 with five reports, no recent review events and no private reviewer or owner fields. Physical device GPS and OS delivery were not tested. No commit created.

## Phase 6 | Deployment preparation

The owner approved testing, security review and deployment preparation. Codex (GPT-6, effort unavailable) kept loopback binding and chose a private staging guide over public release. A restart could replace a saved report timestamp with a sample age. Removed the positional reset, added restart coverage, production configuration guards, response headers and readiness. No hosted data was modified.

Node 24 npm ci completed. The production npm audit reported zero known vulnerabilities. DEMO_TEST=1 node --test api.test.js passed six checks. The isolated restart fixture intentionally used a temporary folder with demo mode disabled and no hosted settings. npm test passed 11 tests and both Chrome flows including mobile and offline reload. Production-mode loopback checks returned 200 for readiness with postgres, the public feed and assets, and 401 for guest profile and admin requests. No physical phone test, independent security audit, external deployment or commit.

## Private GitHub and restricted staging

The owner chose a private LocalSignal repository and a free Render preview with restricted access. Codex (GPT-6, effort unavailable) chose a separate workshop session cookie so the existing bearer token still controls profile and moderation permissions. Direct asset and API requests without the cookie were a failure case. Default startup stays on loopback. The repository includes the accumulated workshop changes from earlier uncommitted phases. No sessions or commit dates were reconstructed.

Node 24 npm ci and DEMO_TEST=1 npm test passed 12 tests and both Chrome flows. The gate test covered blocked requests, incorrect and correct passwords, cookie flags and guest admin rejection. The local history scan found no matches for configured secrets or common credential patterns. Render deployment and live HTTPS verification pending at preparation time. Commit reference: see git log -- render.yaml for the actual preparation commit.

## Read-only judging scenario

The owner approved public access to a fictional read-only demo while retaining the private Supabase gate. Codex (GPT-6, effort unavailable) found five existing incidents outside the six-hour window. Instead of refreshing them or sharing a password, the server serializes the workshop fixtures before any submissions, with a fixed scenario clock. The public routes serve only that snapshot and explicitly listed assets. No database rows changed.

Node 24 npm ci and DEMO_TEST=1 npm test passed 12 automated checks and both Chrome flows including the mobile and desktop demo, 12 pins, three help posts, a repeat, no private API requests and the existing offline checks. See git log -- demo/index.html for the release commit.

## Public map with confirmed submissions

The owner requested direct public browsing and removal of the judging scenario and password. Codex (GPT-6, effort unavailable) chose an explicit publication flag over deleting or exposing private workshop submissions. Five earlier incidents and four help posts remained private after migration. The public feed was empty. Matching new submissions exclude private incidents. New browser posts require a confirmed account and stay unverified.

Node 24 npm ci and DEMO_TEST=1 npm test passed 12 tests and both Chrome flows, including mobile and offline. The schema test verifies that private fixtures are excluded even when a new title matches. Signed-in Chrome checks used a simulated identity. See git log -- supabase/migrations/20261226000100_public_feed.sql for the release commit.
