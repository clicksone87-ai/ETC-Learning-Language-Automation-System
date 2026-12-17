# ETC project handoff

The active VS Code chat is the coordinator. Use one local checkout and keep the other editor agent idle. These roles are for development. They do not run inside the ETC application. Project instructions and existing approval policies still apply.

## On TAKE OVER

1. Read AGENTS.md, README.md, PROGRESS.md, the requirements matrix, the latest testing report and HANDOFF.md if present. Check the active branch, current commit, staged and unstaged edits, and untracked project code. Preserve local work. Check active jobs before starting new ones. Resolve discrepancies using current files and test evidence.
2. Write a brief checkpoint before editing. The coordinator owns HANDOFF.md, PROGRESS.md, shared contracts, integration, documentation and release decisions. Reuse existing task and decision records. Keep personal data, cookies, tokens, full chat transcripts, raw web results and machine-specific secrets out of checkpoints.
3. Explicitly delegate relevant tasks in groups of at most three subagents, respecting lower session limits. Give each one a bounded question, permitted files, expected result and test. Keep a single writer per file and a single owner of shared test infrastructure. Wait for results, review changes and close finished agents before reusing slots. Never claim a role ran unless the session reports that it ran. If custom roles cannot be loaded, use built-in agents with the same instructions or handle the work serially.
4. Start with a non-editing check of the current blocker. If Instagram publication times are still missing, have discovery trace the data contract, qualification specify boundary cases and runtime check dependency health. Agree on the fix before parallel edits. Missing or unverifiable social dates stay outside qualified results. No access-control workarounds.
5. Fix demonstrated problems first. Preserve global scope, 24-hour social and seven-day web limits, human-reviewed drafts and zero added spending. Keep discovery and external sending off during isolated tests. Do not alter a running live system. Continue independent tasks if a permission or service is unavailable.
6. After each milestone, record changed files, tests actually run, errors and the next concrete action. If interrupted, the next agent should reconcile current changes and retest uncertain work.
7. Run the relevant build, isolated tests, browser checks and audit as documented in the checkout. Use the separate etc_test database. Review visual differences before updating baselines. Never wipe live data. Request independent privacy and verification reviews. Fix confirmed issues and repeat affected checks.
8. Finish with tested results, untested items, remaining blockers and the next task for the other chat. Distinguish recorded metrics from newly verified data. Do not infer 500 leads per day from short samples. No publishing or pushing without authorization.

## Roles

- **etc-discovery** — Repair permitted source adapters, date parsing and evidence preservation.
- **etc-qualification** — Evaluate multilingual buyer intent, lead quality, freshness and duplicates.
- **etc-backend** — Maintain the TypeScript API, PostgreSQL, scheduler, workers and live updates.
- **etc-drafts** — Test AI routing, offline writing, Gmail drafts and channel controls.
- **etc-training** — Evaluate the company model, reviewed datasets and offline inference.
- **etc-dashboard** — Improve Vue dashboard usability, accessibility and live update reliability.
- **etc-runtime** — Check Docker, Windows compatibility, dependency conflicts and recovery.
- **etc-privacy** — Review the patch for credential exposure, contact permissions and data handling.
- **etc-verification** — Independently review acceptance criteria, source yield, regressions and release evidence.

## Checkpoint format

- Timestamp with time zone, active agent and objective
- Branch, commit and local changes
- In progress, file ownership and active test jobs
- Verified work and test results
- Blockers, pending decisions and risks
- Next concrete step and success condition
