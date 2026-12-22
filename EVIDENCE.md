# LocalSignal | Codex Evidence Pack

Draft for the workshop competition. The intermediate stage names are provisional until checked against the organizer's guide. This is a retrospective from actual work in the project conversation. No interviews, field deployment or live emergency data are claimed.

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

- Confirm workshop date, exact deadline, stage labels and evidence format.
- Add the builder's own explanation of the annoying situation, choices and trade-offs. Capture consented, anonymized usability feedback if available.
- Try to falsify the demo with a paraphrased forward. Exact title matching misses it. Record this limitation and any change measured against a small labelled dataset.
- Publish the reviewed repository, verify a green hosted check and attach the runnable source ZIP. Test from a fresh folder. Record the public URLs and a short demo video if permitted.
