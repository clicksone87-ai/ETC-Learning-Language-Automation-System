# ETC takeover

## 17 December 2026 · 18:30 PKT · Codex coordinator

Started on main at 5482fa8 with only the untracked ZIP. Inspected its 20 entries, validated all nine TOML and Markdown pairs for matching names, descriptions, instructions and tool scope, installed 18 definitions and docs/etc-agent-workflow.md, skipped SETUP.md and ignored the ZIP. Added takeover links in AGENTS.md, CLAUDE.md and PROGRESS.md.

Live Docker has five services up, including healthy web, worker and Postgres. Read-only inspection found migrations 001–010. Disposable scraper pip check reproduced the pyppeteer 2 vs urllib3 2.8.1 conflict. No live changes. Next, review Instagram dates, freshness and dependencies with three read-only specialists before assigning edits. Coordinator owns scripts, DB, builds, Git and handoff. No test jobs running yet.

## 17 December · 18:36 PKT · main after f7de1f7

The three first specialists traced and reproduced the defects before editing. etc-discovery fixed the pinned Instagram published_at/link contract in scrapers/app.py. Five offline cases pass. All 84 historical hashtag records had null dates. etc-runtime isolated the fallback in scrapers/Dockerfile and facebook_fallback.py. Coordinator integrated and started the disposable image build. etc-qualification owns intent.ts and qualification.test.ts, with ten focused checks passing after the coordinator's fresh() fix. Further promotion cases in progress. etc-drafts owns writer, gmail and new draft tests. etc-dashboard owns web and browser fixtures. Baseline host install/build passed with host Node 22, repeat under local Node 24.24.0.

Coordinator added migration 011, age rechecks and staging metrics. Integrate server, workflow and worker next. No live changes. Source readback includes false positives and zero human confirmations. Do not infer yield from historical run totals.

## 17 December · 18:49 PKT · main after f7de1f7

Node 24.24.0 npm ci and build passed. etc-backend added eligibility tests. After integrating etc-drafts and etc-dashboard the first Compose suite passed 33 checks, browser passed both journeys twice with no axe findings. Drawer screenshot prompted a toast fix. Both isolated scraper runtimes pass pip check. Instagram first returned 24 with zero dates. A bounded matching detail lookup now recovers three dates from 24, none fresh. Six Python checks pass. Read-only Gmail login rejected. No remote draft created. scripts/yield.ts recorded 1,087 accepted events, 915 unique, ten current, two with recorded permission and zero reviewed for the 24 h ending 13:30 UTC.

Added 012 usage reservations and Compose environment limits. Initial recovery build found an optional API key type mismatch. Corrected, rerun pending. etc-privacy found inferred permission, synthetic suppression and reader risks. Coordinator owns backend fixes and tests. etc-dashboard is adding evidence capture in its existing files. Run final independent verification, rerun suites and audit, record the matrix, and commit locally. The running stack remains unchanged on 010.

## 17 December · 18:57 PKT · main after f7de1f7

Both independent reviews completed. Added 013 to protect legacy permissions and both contact fingerprints, isolated synthetic writes and excluded enriched text from grants. etc-dashboard added permission capture. Coordinator addressed etc-verification findings on alias suppression, review job duplication and as-of reporting. The revised replay retains four of ten and flags five of 248 age-eligible unique records overall. Zero reviewer confirmations. Earlier replay counts are superseded.

Isolated recovery on 012 passed startup, restart, manifest checks and separate restore. After 013 browser passed three journeys, then Compose passed 38 tests. Audit passed 31/20/25 and zero npm findings. Synthetic offline training passed. Gemini metadata, Groq model list and OpenRouter account/model endpoints responded 200. Gmail password contains a configuration label. Added a guard and worker-only mailbox status. Next run final regression, screenshot review, recovery and Git scan. No specialist edits pending.
