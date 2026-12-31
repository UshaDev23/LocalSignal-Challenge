# LocalSignal | Codex evidence pack

**Build with Codex · One-Month Challenge**

[Live application](https://localsignal-preview-rrex.onrender.com/) · [Setup and reproduction](README.md) · [Git history](https://github.com/UshaDev23/LocalSignal-Challenge/commits/main/) · [Passing release checks](https://github.com/UshaDev23/LocalSignal-Challenge/actions/workflows/checks.yml)

## Project and timeline

LocalSignal is an individual project about a common ambiguity in forwarded messages. A resident sees a road closure forwarded just now. The underlying observation could be much older. The design question was how to show the age of that observation without losing evidence that the message circulated again.

The builder reports attending the workshop on **5 December 2026** and starting this separate project in the **second week of December 2026**. The exact start day was not recorded. The first Git commit on 22 December captured an existing prototype. It does not document the work that preceded it. The public-map release was committed on 26 December. The form specifies one month from attendance, which gives 5 January 2027 by calendar arithmetic. The exact cutoff time and submission receipt are not documented here.

This is a retrospective based on the project conversation, repository and test results. No interviews, field trials or emergency response outcomes are claimed. Codex assisted development. The application does not call an AI model to verify reports.

## 1. Understand

The problem is easy to reproduce. A message arrives at 09:24 and is forwarded at 09:51. At 10:00 a resident should see that the report is 36 minutes old, even though the forward arrived nine minutes ago. These are illustrative times. Frequency and impact in real communities have not been measured.

**Success criterion.** One matching repeat should add a submission without creating a new pin, renewing the incident, raising its score or granting verification. See the [regression test](api.test.js).

## 2. Plan

The builder chose a neighbourhood-scale application with a map, manual reports and a help board. The first iteration used a local Node server. The subsequent plan separated observations from incidents in PostgreSQL and introduced authenticated posting, moderation and alerts. The original [planning record at the baseline](https://github.com/UshaDev23/LocalSignal-Challenge/blob/ccf41c22a7158f6d715456f2625b6464aa963311/README.md) shows the early scope.

The matching rule is deliberately narrow so judges can inspect it directly. Matching uses title, category, distance and time. It can miss paraphrases or combine distinct nearby events. Automatic ingestion and AI verification are outside the implemented scope.

## 3. Build

| Builder goal | Codex contribution | Inspect the change |
| --- | --- | --- |
| Browse nearby reports and coordinate help | Built the Leaflet map, Express endpoints, matching and browser checks | [Baseline ccf41c2](https://github.com/UshaDev23/LocalSignal-Challenge/commit/ccf41c22a7158f6d715456f2625b6464aa963311) |
| Keep submissions distinct from incidents | Added relational tables, a PostgreSQL adapter and TLS trust configuration | [Schema 2ccf6e4](https://github.com/UshaDev23/LocalSignal-Challenge/commit/2ccf6e43e9377ed86f30d7cfb38080f2497c0336), [storage eb8d0bc](https://github.com/UshaDev23/LocalSignal-Challenge/commit/eb8d0bcc6a9b2fa41cf9e0219ff4adf038f87461), [TLS 57771ae](https://github.com/UshaDev23/LocalSignal-Challenge/commit/57771ae0389ae122875976268f31e31049bafa77) |
| Require confirmed accounts for posting | Added registration, login and server-side identity checks | [Auth 8a090f2](https://github.com/UshaDev23/LocalSignal-Challenge/commit/8a090f2063e9932c8c41877074f2ed57736637fe) |
| Add private profiles, ownership, review and nearby alerts | Implemented the UI, admin allowlist, audit history and notification preferences. The builder approved one admin and optional GPS. | [Combined implementation b8a13ed](https://github.com/UshaDev23/LocalSignal-Challenge/commit/b8a13ed6c417e25dcfdabd5ffc8837e448c32473) |

The combined commit contains several work sessions. No separate historical commits were invented for those sessions.

## 4. Test

Run `npm ci` followed by `npm test` with Node 24 and Chrome installed. A fresh export of commit `af3d2ff` passed **12 Node tests and two Chrome flows** without the builder's .env file or local records.

| Evidence | What was checked |
| --- | --- |
| [API tests](api.test.js) | Matching forwards, attempted client verification, distant reports, invalid inputs, size limits, production configuration, restart timestamps and public access |
| [Database tests](schema.test.js) | Disposable PostgreSQL constraints, independent ownership, private workshop data, moderation permissions, stale decisions and unchanged freshness after review |
| [Auth tests](auth.test.js) | Confirmed identities can proceed. Missing or unconfirmed identities cannot post. |
| [Browser checks](test.js) | Filtering, help board, submission, mobile layout, alert preferences, repeat suppression and offline reload |
| [Mobile authentication](auth-browser.js) | Simulated signup, confirmation prompt, login, session persistence, signed-in report, profile, moderation screen and logout |

The tests use simulated identities, coordinates and notification delivery where appropriate. They do not prove email delivery, reliable background notifications or operation on a physical phone. Run `node --test --test-name-pattern="a repeated forward" api.test.js` to inspect the central claim independently.

## 5. Review

- **Freshness.** The early implementation replaced the original time on a repeat. The earlier work log records a 17 ms difference on the failing run. [Fix 2e1e098](https://github.com/UshaDev23/LocalSignal-Challenge/commit/2e1e0986e66fd34ca4dcb08ea83037903fa12e57) introduced a separate repeat timestamp. Later checks covered restart behaviour and matching after moderation. The score still depends on original age and review status.
- **Map quality.** The builder reported a map covered by API-key warnings. Chrome counted warning images as successful tile loads. Codex visually inspected the result, switched to standard OpenStreetMap tiles and checked that streets and labels appeared. The automated checks verify the tile source and attribution.
- **Publishing decision.** The builder first approved a [read-only judging snapshot](https://github.com/UshaDev23/LocalSignal-Challenge/commit/6c603c490987a7bac7a449cde671328add25b0b4), then rejected the approach because fictional incidents could mislead visitors. That revision was pushed but was not deployed to Render. The [public release](https://github.com/UshaDev23/LocalSignal-Challenge/commit/af3d2ff644ffa3be6c953a3387e92d22263a66ec) removed the snapshot and password. The migration preserved five earlier incidents and four help posts privately. The map can honestly be empty.
- **Repository review.** A scan of the first 11 commits found no matches for the configured secrets or selected credential patterns, and no tracked .env files, private key files, archives or local data.json. A pattern scan cannot establish code ownership or guarantee the absence of sensitive material. The builder authorized anonymization. The publication branch replaces personal email metadata with a GitHub noreply address. This changed commit IDs while retaining all 12 original file trees, commit messages, names and timestamps.

## 6. Document

The builder supplied the eight stage names from the submission form. Codex replaced provisional labels, separated current behaviour from historical experiments and checked setup against a clean export. [README.md](README.md) gives a signed-out walkthrough, a reproducible test and a separate hosted setup path. [AGENTS.md](AGENTS.md) records the project's working rules. [DEPLOYMENT.md](DEPLOYMENT.md) covers deployment and rollback.

The earlier [development notes at af3d2ff](https://github.com/UshaDev23/LocalSignal-Challenge/blob/af3d2ff644ffa3be6c953a3387e92d22263a66ec/EVIDENCE.md) retain the original phase-by-phase record. Statements about work pending there describe those earlier checkpoints.

## 7. Ship

The builder authorized a private repository, restricted Render preview and later public map with confirmed submissions. Codex prepared the [Render configuration](render.yaml), deployed the release and checked the hosted service.

[Open the deployed map](https://localsignal-preview-rrex.onrender.com/). At release the signed-out map opened, both posting controls requested login, guest submissions returned HTTP 401 and the removed sample URLs returned 404. During the submission review a fresh signed-out Chrome session confirmed HTTP 200 for the home page, health check and public feed, and HTTP 401 for profile and admin requests. No live test posts were added.

## 8. Automate

The [GitHub Actions workflow](.github/workflows/checks.yml) runs on pushes and pull requests. It checks out the revision, selects Node 24, installs locked dependencies and runs the test suite. [Commit d454a66](https://github.com/UshaDev23/LocalSignal-Challenge/commit/d454a66511e63b9a508605036f45b5db6bfd540d) introduced automated checks. The public-map release passed CI in the original private repository. [View the challenge repository runs](https://github.com/UshaDev23/LocalSignal-Challenge/actions/workflows/checks.yml) for independent checks of the published source. Render deployments remain manual. The 15-second application poll is separate from build automation.

## Codex capabilities and model record

Prompt goals below are summaries of the builder's requests. Private messages and credentials are excluded.

| Prompt goal | Capabilities used | Model and effort evidence |
| --- | --- | --- |
| Build the initial project, fix duplicate handling and prepare early competition records | Workspace inspection, code generation, regression testing, Git and documentation | Codex. Exact model and effort unrecorded. |
| Add storage and account login | SQL migrations, PGlite tests, server integration and simulated browser sessions | Codex. Exact model and effort unrecorded. |
| Test signed-in reporting, add profiles, moderation and alerts, repair map tiles and prepare the release | Code edits, Chrome automation, visual inspection, database checks and release review | GPT-6 as recorded in the development notes. Effort unavailable. |
| Prepare GitHub and Render, reconsider public sample data and deploy | Git, GitHub Actions inspection, Render deployment and signed-out checks | GPT-6 as recorded in the development notes. Effort unavailable. |
| Review the submission against the supplied form | History inspection, clean installation, Chrome checks and evidence editing | Codex using GPT-6. Effort unavailable. Locate this review with `git log -- README.md EVIDENCE.md`. |

No model comparison or effort experiment is claimed. The builder chose what to publish and retained control of account permissions. The builder authorized publishing the cleaned history. Competition form submission remains a separate step.

## Publication review

The builder asked Codex (GPT-6, effort unavailable) to anonymize email metadata and publish the documentation. The builder selected a separate challenge repository to avoid publishing cached references to the original private commits. Render continues to use the private repository. Codex compared all 12 original revisions by tree, names, dates and message. Six email fields changed across three commits. A second scan found no personal Gmail addresses or matches for configured credentials in the cleaned lineage. The publication commit updates documentation links only. See the [documentation history](https://github.com/UshaDev23/LocalSignal-Challenge/commits/main/EVIDENCE.md).
