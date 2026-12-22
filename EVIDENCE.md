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
