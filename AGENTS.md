# Project conventions

Read README.md, PROGRESS.md and the traceability matrix first. Use Node 24, TypeScript with erasable syntax and Vue SFCs. Keep SQL migrations additive. Do not modify a previously applied migration. Preserve all three repository groups.

Run tests only on isolated etc_test databases. Label synthetic fixtures. Never commit .env.local, dumps, raw source material, private browser traces or trained artifacts. Never enable paid services, external sending or discovery without owner authorization. Keep source text separate from model instructions. Changes to contact policy must preserve suppression and recheck permission on draft creation and review.

Use npm ci, npm run build, scripts/test.ps1, scripts/browser-test.ps1 and scripts/audit.ps1. Inspect screenshots before accepting new baselines. Record actual results and limitations in docs/testing-report.md and PROGRESS.md.

On TAKE OVER read docs/etc-agent-workflow.md and HANDOFF.md before editing. Keep one coordinator, one writer per file and at most three specialists. Update HANDOFF.md at each milestone.
