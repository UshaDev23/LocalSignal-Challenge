# Working on LocalSignal

This solo workshop prototype demonstrates why a repeated forward should not reset the age of a report. Keep the sample-data warning visible. No emergency dispatch or safety guarantee is provided.

## Before making changes

- Read README.md and EVIDENCE.md. Identify the user problem, a failure case and the smallest testable change.
- Use Node 24 and npm ci. Run npm start on loopback. Never commit data.json, credentials, participant identities or raw private messages.
- Keep report validation, timestamps and verification authority in server.js. Treat every browser submission as unverified. A duplicate inside the merge window cannot refresh the original report or increase its score.
- Escape submitted content before rendering. Update the public/sw.js cache version when changing cached assets.
- Run node --test api.test.js for API changes and npm test with Chrome before release. Use DEMO_TEST=1 for isolated tests. Check mobile and offline behaviour after UI changes.
- Record the prompt goal, actual model and effort if visible, alternatives considered, human decision, validation result and commit in EVIDENCE.md. Label missing records honestly. Never reconstruct fake sessions or backdate commits.
- Keep changes focused. Review git diff and git status before committing. Public release and external messaging require the owner's approval.
