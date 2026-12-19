# Local upgrade verification · 19 December 2026

The owner initially deferred Gmail during deployment. The deployment finished after the original noon deadline. Application `439ff1f` runs through migration 022. Earlier snapshots below are historical. The original acceptance wording and the [scope of the score](requirements-traceability.md) are unchanged.

## Evening verification · 19 December 2026

Node 24.24.0, npm ci, production build and scripts/audit.ps1 passed. The audit retained 31, 20 and 25 repositories and found zero npm vulnerabilities. The first isolated run had 140/142 passing because a new refusal check and its parent failed on the expected error message. The request was already closed. The corrected check asserts refusal or closure and verifies no channel was created. After independent reviews, scripts/test.ps1 passed 145/145 on isolated etc_test, zero skipped. The network-disabled Python Docker suite passed 15/15. The first noninteractive script launch failed a Windows authorization check. The rerun used a process-only execution policy for the reviewed local scripts. No system-wide policy changed.

The initial browser run passed 2/4. A new select made the service locator ambiguous and the built UI predated recipient-change handling. Scoped the locator to the service label and rebuilt. The isolated scripts/browser-test.ps1 rerun passed 4/4, including narrow-screen platform reply, evidence reset on recipient change, address capture, queueing and existing accessibility and visual checks. Inspected the synthetic mobile reply form. No screenshot baselines changed.

Privacy and verification reviews covered link types, sibling revocation, regional redirects, invalid Instagram dates and work intent. Migration 022 centralizes thread eligibility. Tests cover stale profiles, rejected destinations, exact thread identity, duplicate submissions, job kind, withdrawal before approval and drafting. The final privacy recheck found no substantial remaining problem in scope. The focused language tests covered 26 workplace phrases in 12 languages and 800 offline language, channel and topic combinations. The existing blind and independent samples together remained at 29/60 detected positives and zero false positives out of 60 negatives. Native review and live delivery are unverified.

All four private backup hashes matched. Replaced the scraper, web and worker containers individually between jobs. Migration 022 applied. PostgreSQL remained up. Nine changed files matched the running image for each of web and worker, and the Python scraper matched. Live read-only Chromium verified the 25-row list, original source review, the three available options for a pending social profile, no unapproved messaging links, 390-pixel drawer and reload. Zero page errors or external requests. Configured Gmail opened read-only at 19:20 PKT with zero drafts. No IMAP writes, external sends or synthetic live records. See [volume](benchmark-report.md) and [limits](lead-operations.md).

## Local reporting verification · 19 December 2026

Windows PowerShell read the live dashboard twice and ran a read-only aggregate query. The second report matched the dashboard at 19 open, six machine-qualified in 24 hours and zero permitted contacts. Windows Notification Center contained one tagged ETC notification. The latest file, history, status and error log were ignored by Git. Chat task creation was unavailable and Windows denied registration in Task Scheduler. Verified the user Startup shortcut, matching running PID, 30-minute interval, updated heartbeat and first scheduled time of 17:19:38 PKT. The local log later showed four scheduled submissions at 17:19, 17:49, 18:19 and 18:49 PKT. The open count progressed from 19 to 20, 22 and 25. The 18:49 report matched the live dashboard at 25 open and 12 machine-qualified in 24 hours. The 18:19 report recorded two discovery failures and the 18:49 report recorded none in the latest 30 minutes. Submission does not verify that a person saw each notification. A fresh Windows sign-in remains unobserved.

An isolated synthetic reporting process with a stub and separate mutex verified overdue scheduling and duplicate prevention. The first stop assertion failed to read a reliable exit status with redirected output. The process had exited with an empty error log. Repeating with a retained process handle, no redirection and a shorter polling delay verified exit code zero after the stop signal. No application changes, database writes, live collection changes or outbound messages. Application suites below were not repeated for this reporting-only change.

## Afternoon verification · 19 December 2026

No new dependencies or migrations. Node 24 production build passed, followed by 131/131 Node tests in an isolated etc_test database, 10/10 scraper tests and 3/3 isolated Chromium tests with existing baselines. Audit preserved 31, 20 and 25 repositories in their groups and found zero npm vulnerabilities. All 14 sampled application files and the scraper source matched their Docker images. Updated the worker and web containers between jobs. Both internal service health endpoints returned 200. The live overview, five list endpoints, event stream and manual refresh passed in Chromium. Local drafts remained at 28. A read-only Gmail Drafts check returned zero at 16:05 PKT. There were no Gmail jobs or synthetic opportunities.

The initial 126-test run passed. Independent review identified a risk of peer-only requests qualifying through urgency or producing a contact grant. A later 129-test run caught a regression for recurring practice. Recurring requests retain their prior qualification behavior, with no automatic contact permission or service match from the new peer patterns. One-off partner requests go to review. The final suite includes urgent cases, Portuguese overlap, conflicting form consent in both orders, deduplication and a rolled-back opt-in import into the local writing queue. The live site integration and a real save remain unverified.

Provider verification covered the new Tavily account check, day boundary and delayed AI ballots, shared web query history, an X connector retirement guard, SearXNG challenges versus transient errors and no new payment activation. See [the acquisition evidence](benchmark-report.md) and [remaining external dependencies](lead-operations.md).

## Release 021 · 19 December 2026

The owner requested continuous overnight discovery and delegated AI request and token limits to the providers. Repository dependencies were already installed with npm ci and were unchanged. Node 24.24.0 production build passed. Final isolated results were 117/117 Node tests via scripts/test.ps1, 10/10 Python tests, and 3/3 Chromium tests via scripts/browser-test.ps1 with no updated baselines. The audit reported zero npm vulnerabilities and all 31, 20 and 25 repository entries. The nine agent pairs matched the ZIP. Independent privacy and verification review covered scheduling, provider timeouts, waits and the dashboard. The reset-header-only follow-up now tests both a 48-hour duration and an absolute reset time.

An intermediate 116-test run passed, then an isolated permission fixture failed its publication-window check while test stacks ran together. Its synthetic publication time now precedes ingestion by one minute, avoiding sensitivity to clock movement. Inclusive real cutoffs and rejection of future timestamps are unchanged. The revised suite passed, including provider reservations and locks, no raw data in planning, retry recovery, API response filtering, redirect handling, automatic failover, offline writing, source timing, suppression and duplicate prevention.

A local backup finished at 04:06 PKT. All four dump hashes verified. Migration 021 added one planning table. The existing database retained 1,625 opportunities and 28 local drafts at the first switch. No database or scraper volume was replaced. The application files matched 13 deployed image hashes and the scraper matched its source. Five application services and eight resource services ran after deployment. Both internal health endpoints returned 200. SearXNG completed another scheduled search at 04:22 PKT without new items. The first 11 discovery runs after 021 reported zero failures, 14 observations, two duplicates and no new qualification. There were 1,637 opportunities and 28 local drafts at 04:21. No synthetic opportunity was present.

Live Chromium checked the two widths 390 and 1440, four provider-managed writer labels, three planning outcomes, seven tutoring-board links, no horizontal overflow in the status panel and no external board subrequests. Six tabs, refresh, the update stream and the empty or unapproved contact states worked. Manual visual inspection covered the mobile status panel and full overview. The resource stack served 15 reference links. A repeated library request hit the cache. Unknown paths and POST returned 403. No raw screenshots, credentials, usage bodies or backups were checked in.

At 04:12 PKT IMAP opened the configured Gmail Drafts folder read-only with zero messages. No Gmail job or eligible address existed. A live authorized draft save remains unverified. No outbound messages or paid search add-ons were enabled. See [provider details and remaining failures](lead-operations.md) and [measured throughput](benchmark-report.md).

## Release 020 · 19 December 2026

A private backup completed before migration. Applied 020 adds recognition of federated status URLs to the existing seven-day social check. The wider 14-day web rule, daily cohort definition and existing review history remain intact. Current source details are recorded in [lead operations](lead-operations.md) and [the benchmark](benchmark-report.md).

- Independent quality and privacy reviews found a false positive for teacher career goals, direct contact refusals, ambiguity of feed authorship, a malformed Google fallback result and stale catalogue snapshots. The implementation now rejects those career statements, blocks explicit contact refusals, holds feed contacts for review and checks both SearXNG adapter names. The catalogue restores its page from the saved record on restart. The first full test run caught a regression in the older Google title-only format. After correction the suite passed 109 of 109 with no skips. A separate testimonial fixture was added after a read-only replay found an archived course review. The final isolated rerun passed **110/110** with no skips or cancellations. The final worker and web image and reference updater were installed from 71d992c.
- Node 24 production build, isolated Chromium suite 3/3 and Python scraper suite 10/10 passed. No browser baselines changed. Inventory audit retained the 31/20/25 groups with zero npm vulnerabilities. Nine release files were compared against the production image including SQL. The initial release used b514f27. Its four configured feed connectors completed successfully. No contact hint by itself was counted as demand.
- Live Playwright review covered all six tabs, 38 status entries, the live stream and manual refresh. Gmail and WhatsApp indicated absent addresses and numbers. Social showed missing permission. Zero page errors. The configured mailbox opened in read-only mode with zero messages in Drafts and zero application Gmail jobs. No real recipient draft, approval or delivery was simulated on the live installation.
- The standalone library returned 15 links on desktop and mobile. Verified a Squid cache hit, a secondary response during a controlled stop of the primary origin and recovery after restart. Unknown paths, invalid Host and POST returned 403. Credential headers are removed before the replicas. The mobile inspection caught encoded BBC descriptions in headlines. The updater now uses headlines only and cleaned the existing snapshot. Chromium at 390 and 1440 pixels confirmed 15 links without overflow, no external subrequests and no exposed markup in BBC titles. The failed IELTS browser route was replaced by the working English at Work route in bee520d.
- GDELT returned HTTP 429, Common Crawl intermittently returned HTTP 504, and SearXNG had three earlier discovery failures. Their retry times remain in force. A successful local health check cannot verify the next upstream response. The live throughput objective is still outstanding.

## Release ddc505e · 19 December 2026 · migration 019

The privacy and verification reviews identified a same-host race during an in-flight read or quota reservation. The loop now checks for a concurrent pause again before making a network call. Shared reader and search accounts honor persisted cooldowns. All three Apify actors pause together for payment, throttling and service availability responses. No settings, source approvals, age limits or schema were changed.

|Check|Result|
|---|---|
|Node 24.24.0 build and isolated scripts/test.ps1|Build passed. First 89/89, then **92/92** after review. Zero skips. Disposable etc_test database and synthetic fixtures.|
|Transport contracts|Integer and future GMT waits, malformed and past hints, 429 and 503 floors, manual retries, dedup completion during a pause, shared account reservations and interrupted fallback passed. The Apify fixture made one mocked plan check and no actor dispatch.|
|Reader safeguards|Same-host throttling at two concurrency points, private address rejection, no fallback after origin denial, shared abort signal, post-abort result rejection and per-batch repeated links passed. A transport budget cannot limit CPU scheduling or database wait time.|
|Scraper tests|10/10 offline Python tests. Instagram detail requests stop on 503 or 429. Only supported delay headers cross the internal bridge. Malformed headers were rejected. Both running Python environments passed pip check.|
|Browser and audit|Two runs of scripts/browser-test.ps1 each passed 3/3 on isolated databases. No baseline updates. scripts/audit.ps1 retained the 31/20/25 repository inventories and reported zero npm vulnerabilities.|
|Deployment|SHA-256 of the five changed TypeScript modules and scraper app matched the built images. Recreated web, worker and scrapers when idle. PostgreSQL and SearXNG were left running. Both checks found 1,400 opportunities with maximum ID 1,400 and migration 019. Two existing source pauses survived.|
|Live read-only review at 00:19 PKT|Worker, web and PostgreSQL healthy. SearXNG and scraper health endpoints returned HTTP 200. All six dashboard tabs opened, 38 source entries loaded, live updates and refresh worked with zero browser errors. Reviewed the local overview screenshot. No mailbox operation or external message.|

Provider-specific waits were tested with deterministic fixtures. No upstream was deliberately throttled. Internal health checks cannot demonstrate usable upstream search. The live sample cannot establish a change in latency or yield. See [measurement](benchmark-report.md) and [source decisions](source-connectors.md).

## Release 919b0cc · 18 December 2026 · migration 019

The owner's new age limits supersede the earlier policy. See [source dates](source-connectors.md) and [recorded yield](benchmark-report.md). No contact permissions, subscription settings or sending controls changed.

|Check|Observed result|
|---|---|
|Migration and boundaries|019 replaces both age functions without editing 001–018. Synthetic tests cover exactly 7 days on social posts and 14 days on other dated records, one millisecond on either side, time zone offsets, future and missing timestamps, expiry during review and social links in imports and web results. No renewal by duplicate evidence.|
|Queries and templates|The 22 enabled search configurations each have 447 distinct terms in 40 languages. All 40 have IELTS and TOEFL searches and draft templates. Two tag configurations have 38 terms each. Some connections still require credentials. No new discovery permissions or larger provider budgets.|
|Review|A privacy review found missing absolute date fields and tag seeding that could revive a disabled language. Independent verification identified multilingual teacher jobs, independent non-exam requests and scheduling gaps. Additional examples caught a Romanian hiring post, an Arabic job search and missed Spanish and Portuguese exam requests. Corrected and retested. Historical cursors retained.|
|Automated checks|Node 24.24.0, npm build, scripts/test.ps1 on disposable etc_test, 83/83 passed. The final wording correction also passed 23 targeted checks and a repeated 83/83 run. Nine Python unit tests and pip check in both environments passed. scripts/audit.ps1 found no npm vulnerabilities and preserved the 31/20/25 inventories.|
|Browser|All three Playwright tests passed with the updated age guidance, isolated database and existing baselines. Live Chromium smoke checked six tabs, refresh, source health dialog, 13/250 daily card, event stream and mobile multilingual search. No page errors.|
|Deployment|All four protected backup hashes passed. The original work volume retained 1,318 opportunities, 1,518 events, 28 channels and 28 drafts at cutover. The migration and worker startup completed. An early Czech exam search returned seven items, six inside the age window and zero qualified. The first Spanish web search returned one item and none passed freshness.|
|Limitations|These checks cannot demonstrate universal language coverage or sustained delivery of 250 genuine leads daily. No native-speaker sign-off, new independent training benchmark or automatic outreach. No new Gmail jobs.|

## Release 9ff98e6 · 14:13 PKT · migration 018

The owner confirmed the configured free accounts. [Source results and access](lead-operations.md) supersede the earlier configuration. No billable feature was enabled. The worker uses local ceilings and account limits. Third-party balances and overage settings have no universal verification. No email was sent, mailbox changed, cloud text generated or offsite backup uploaded during this release.

|Check|Observed result|
|---|---|
|Local build|Node 24.24.0, npm build including TS, Vue and Vite, and Docker builds for the app and SearXNG passed. The earlier clean npm ci remains current. No dependency or migration change.|
|Automated tests|scripts/test.ps1 passed 77/77 against temporary etc_test. An initial payment test inherited a synthetic Lemmy cooldown. The corrected fixture resets that cooldown on etc_test before dispatch. HTTP 402 now stops a request after one attempt and blocks re-dispatch for a day. The X test checks the string timestamp and Indonesian code.|
|Browser|scripts/browser-test.ps1 passed 3/3 on isolated etc_test. Checked connection guidance, refresh, keyboard handling, narrow widths and accessibility. No baseline update. Live Playwright verified six tabs, live stream, target, status dialog, mobile multilingual search and Gmail status. No page errors.|
|Dependency and data checks|scripts/audit.ps1 passed with 31/20/25 repository entries and zero reported npm vulnerabilities. Both scraper environments passed pip check. Eight Python unit tests passed. Git scans checked the private values, excluded files, original acceptance criteria, local links and nine agent pairs.|
|SearXNG|In the original container standard HTTPS returned 200 while Chrome and Firefox transport profiles timed out. The pinned image included compiled Python. Rebuilding bytecode was necessary to make both client profiles report disabled. Weekly queries then worked in a separate container. The deployed service returned 23 items with no engine failures. The scheduled Chinese retry and a Japanese search both succeeded.|
|DuckDuckGo|The DDGS bridge returned seven items through fallback. Direct HTTP 202 challenge observed alongside a successful Yahoo response. No claim of direct DuckDuckGo recovery.|
|Apify|Checked the free plan and remaining allowance, actor schemas and prior failures. Released only the application's delay for three confirmed HTTP 400 errors after correcting X input and verifying an elapsed polling interval. Preserved usage and job history. The actual worker returned two dated posts outside 24 hours. No qualification.|
|Runtime|Web and worker refreshed while idle. Five containers running with PostgreSQL and scraper volumes retained. The first 16 post-confirmation completions through 14:11:40 PKT had no errors and no additional qualifiers. See [measurement](benchmark-report.md). No long-running stability or daily target claim.|

## Release cfccf26 · 13:36 PKT · migration 018

This release supersedes the earlier 017 snapshot below. The new target is 250. See [route details](lead-operations.md) and the [24-hour comparison](benchmark-report.md). There were no application sends, mailbox writes, paid activations or cloud generations. Account checks were read-only.

|Check|Observed result|
|---|---|
|Install and build|Node 24.24.0, npm ci, TypeScript, Vue type checking, Vite and both runtime Docker images passed.|
|Isolation|The final scripts/test.ps1 run passed 75 of 75 on temporary etc_test. Upgrade rehearsal from 010 includes 018 and exact social expiry through a search result URL. Full run included concurrent dedup, suppression, grant and revocation, approval, Gmail doubles, offline routing, fallback, search, and daily target exclusions.|
|Discovery|Six new synthetic connector checks passed. Eight Python fixtures passed. Both the isolated Facebook environment and primary Python installation passed pip check. Contact extraction covered multilingual punctuation, international WhatsApp links and first-person location evidence.|
|Multilingual regression|18 qualification groups, all 89 original terms and every language template exercised. The four synthetic sets now yield 32/32, 48/60, 19/30 and 10/30 positives, with no false alerts across their 152 negatives. These are regression results after inspecting errors. The two formerly held-out sets are no longer independent. Human precision and recall remain unknown.|
|Dashboard|Reviewed new synthetic overview images at 1440, 820 and 390 pixels before replacing the three baselines. The final scripts/browser-test.ps1 run passed all three journeys. Three targeted axe scans reported zero violations. Live Playwright opened all six tabs, five list responses returned 200 and 38 operation entries loaded. Event stream connected and manual refresh worked. No browser errors. No private lead screenshot committed.|
|Deployment|Protected local backup passed four hash checks. Preserved the running data volume, with unchanged counts of 1,237 opportunities, 1,434 events, 28 channels and 28 drafts immediately before and after 018. The five services were up after the last refresh. A new restore of the live database was not performed.|
|Security|Audit checked 31/20/25 inventories and found zero npm vulnerabilities. Nine agent pairs still match the ZIP. Credential and token pattern scan passed. Web has no Gmail password. The worker validated free Apify plan, zero fee, included credits and platform cap before opting in Facebook and LinkedIn. Synthetic plan changes and missing fields were rejected. No runtime actor dispatch was forced.|
|Limits|The browser integration was unavailable, so the local Playwright package ran the live and isolated checks. Three concurrent specialists hit a workspace credit error. The coordinator completed integration and review serially. This follow-up lacks an independent agent review. No conclusions about sustained lead volume, actual production precision, unverified provider bills or support for every language.|

At 13:39 PKT, mobile Playwright used the live list search for three languages, two interview terms, Gmail and WhatsApp. All seven requests returned HTTP 200. Both “entrevista” and “面接” returned three rows. Gmail and WhatsApp returned zero. The mobile Gmail status was configured. The worker independently opened the mailbox read-only and counted zero messages. Docker reported zero restarts for the five current containers. Only the worker had the Gmail credential. The separate desktop URL handler launch was blocked by the workstation policy. The protected post-deployment backup passed all four hashes.

The aggregate contact check in scripts/yield.ts type-checked separately and reproduced the [24-hour comparison](benchmark-report.md) with eight records containing a contact hint and no qualifying demand in those eight. The first six queries on 018 included Indonesian, Arabic, German and Thai. A seventh in French brought the number of dated items to 31, all stale.

At 13:41 PKT the scheduled Chinese web search retry reported unavailable engines. The Tamil Facebook search completed with zero results. The first nine post-upgrade attempts on 018 included one failure, 31 dated items, none fresh, and zero new qualified leads. No prior source timestamps or permissions were overridden. A known-value scan found zero matches in the latest 20 minutes of service logs or the built JavaScript. This bounded check cannot establish that all logs or external systems are free of secrets.

## Gmail follow-up at 12:47 PKT

The host and then the recreated worker authenticated to the configured Gmail account over TLS and opened Drafts in read-only mode. Both reported zero messages. The worker was idle before recreation. All five services stayed available after the worker returned to healthy status. The dashboard reported Gmail configured, and both worker and Gmail configuration heartbeats were current.

Read-only database counts showed 28 pending social drafts, zero email channels, zero email drafts and zero Gmail jobs. No mailbox writes or external sends occurred. The earlier simulated save and retry checks remain the only evidence for saving a draft. A live save requires an approved email for a permitted contact. This configuration change required no application or migration edits.

## Checks before the switch

|Check|Result|
|---|---|
|Independent review|Runtime and verification identified that a 170-second source request could outlast the one-minute worker check. The privacy review confirmed the controls needed to prevent cloud generation, metered source calls and Gmail access.|
|Heartbeat|A separate transaction refreshes the worker and configured mailbox status every 15 seconds during a batch. Heartbeat writes cannot overlap. New refreshes stop at the four-minute job limit. The last heartbeat can remain healthy for up to one more minute. A simulated clock exercised busy, expired and failed jobs on an isolated database.|
|Install and build|Node 24.24.0, `npm ci` with lifecycle scripts disabled, 203 packages. `npm run build` passed with 2,232 modules, 125.51 kB main JS and 49.37 kB gzip.|
|Regression|`scripts/test.ps1` passed 63/63 on a disposable `etc_test` database in 23,620.73 ms reported by Node. No failures, skips or cancellations.|
|Browser|`scripts/browser-test.ps1` passed all three isolated Chromium journeys in 38.1 seconds. Three focused axe scans had no findings. No new baselines.|
|Audit|`scripts/audit.ps1` checked the 31/20/25 repository groups. npm reported zero vulnerabilities. The excluded runtime was absent.|
|Recovery rehearsal|Separate images, project, port and temporary volumes with discovery off and no production credentials. One synthetic record persisted through restart. A new isolated `etc_test` restored the record, six knowledge services and all 17 migrations. All four hashes passed. Disposable volumes removed.|
|Image check|PowerShell initially treated Docker build progress on stderr as an error. Repeated the build in quiet mode and verified the application and scraper filesystem layers matched the rehearsed images. Prior local images retained under `before-017-20261218`.|

### Follow-up backup verification

The independent privacy review flagged shared temporary names and incomplete cleanup on export errors. The first concurrent rehearsal failed in one process without capturing its error. A separate forced same-timestamp run reproduced a Windows folder collision. The isolated harness also needed a duplicate encoding marker removed. The final host helper at `e78e6e6` uses unique run IDs in both locations and runs cleanup even if pg_dump fails. Two same-timestamp backups and two ordinary overlapping backups verified all 16 hashes. An intentionally missing synthetic table caused the expected export failure and left no temporary archive. The final helper produced a full archive that restored one synthetic opportunity, six knowledge services and all 17 migrations to a fresh isolated `etc_test`. Disposable services and volumes were removed. These follow-up checks used no user records.

## Live deployment and read-only observations

The worker and web stopped with zero ready or running jobs and zero pending batches. PostgreSQL stayed on its original volume. Before starting the replacement services the operator verified a local full dump and three subsets. After the upgrade a second local set was created. Both sets passed archive inventory, four SHA-256 checks each and Windows access checks for the directory and files. New directories grant access to the executing user and SYSTEM. No change to existing backup permissions. No live restore, external transfer, power-policy change or Windows reboot.

Web applied 011–017 at 12:10 PKT before the worker resumed. Comparing order-independent digests of the original columns in 46 tables showed changes only in the migration and usage tables. The check covered 1,233 opportunities, 1,429 evidence records, 28 drafts, 28 channels and permission decisions, 39 source definitions and 2,159 queries. The original PostgreSQL and scraper volumes remained attached. The comparison excluded new columns. The updated views held 25 unconfirmed channels for evidence and blocked three invalid social references. Existing decisions and draft text remained in storage.

`scripts/diagnose.ps1` passed. The worker heartbeat advanced after the migration. Five services were running with zero restarts and the configured restart policy. PostgreSQL, web and worker reported healthy. Only the dashboard port was published on loopback. GET checks verified the dashboard HTML, script and stylesheet, health, 14 daily totals, five tab totals matching the summary, quota and source status, and the live event stream. Only aggregate results were recorded. No fixtures or test writes were sent to the pilot.

At 12:11 PKT there were 15 open candidates, zero explicit positive decisions and zero permission-cleared contacts. The current qualified view contained no undated social posts, expired evidence or future timestamps. Operations showed ten healthy routes based on prior success, one degraded, twelve missing credentials or feed configuration, and eleven without free-service confirmation. By 12:13 the first four scheduled runs had completed the discovery, normalization, classification and deduplication stages with no failures and zero accepted evidence. By 12:17 PKT six runs had completed with no failures. One new Mastodon observation had a date inside the 24-hour window. It was deduplicated, classified, scored and stored. It did not qualify. The count of opportunities rose to 1,234, with no new synthetic rows or failed jobs. This verifies ingestion without implying a rate. See the [overlapping 24-hour report](benchmark-report.md).

The 12:23 PKT check confirmed nine completed runs across seven routes with no failures, one new unique observation and no new qualifications. Dashboard totals and the worker heartbeat were rechecked. The original provider selections remain as private comments. Runtime controls confirmed offline rules, both free-service lists empty and all four cloud adapters unavailable. The invalid assignment in the Gmail field was cleared. No Gmail login was retried. No real mailbox draft, cloud generation, automatic message or paid activation occurred during the switch. Owner access, vendor billing and independent human lead quality remain separate checks.

---

# Release verification · 18 December 2026

The application at `d296911` on local main passed the isolated regression and recovery runs through migration 017. `eb22a9b` and `82741c9` preserve the two independent synthetic evaluations. Both are separate from the application. The existing live pilot remained on 010. The following checks supersede earlier counts below. See the [89 requirements and 33 criteria](requirements-traceability.md) and [measured outcomes](benchmark-report.md).

## Local execution

|Check|Observed result|Scope|
|---|---|---|
|Installation and build|`npm ci` installed 203 packages using local Node 24.24.0 in the takeover. The final `npm run build` passed TypeScript, Vue and Vite with 2,232 modules. Main JS was 125.51 kB and 49.37 kB gzip.|No global runtime replacement. Both reporting scripts also passed a separate strict NodeNext TypeScript check with erasable syntax.|
|`scripts/test.ps1`|**62/62** passed, zero skipped, cancelled or failed. Node reported 19,261.42 ms excluding setup.|Disposable Compose `etc_test`. Includes nested checks and upgrade from a synthetic 010 seed. Original evidence, prior approvals and explicit decisions survived. Inferred and malformed grants became unusable.|
|`scripts/browser-test.ps1`|**3/3** passed in 38.9 seconds. The three focused axe scans reported no violations.|Isolated Chromium checks covered the six tabs, demand confirmation, permission and revocation, edit and review, follow-up status, duplicates, reconnection, source health and quotas. Comparisons used inspected 390, 820 and 1440 px baselines. Limited accessibility and browser coverage.|
|`scripts/audit.ps1`|All three repository groups preserved with 31, 20 and 25 entries. No npm vulnerabilities reported. Excluded runtime absent.|No independent container image vulnerability inventory. The six Python fixtures and both separate `pip check` runs passed on the unchanged scraper implementation on 17 December.|
|Docker restart and restore|Five services started. Six company services, 39 sources and 2,159 queries present. One synthetic opportunity survived restart. Four dump hashes verified. Restore recovered the opportunity and all 17 migrations.|Separate Compose project, port 45329, images, credentials and volumes. Disposable copy of setup, start, restart-smoke, backup and restore scripts. Discovery and training off, rules only, no live credentials. Original isolated `etc_test` renamed before restore into a fresh `etc_test`. Test volumes removed. No live restore or offsite upload.|
|Agent and Git checks|Rechecked exact ZIP bytes for 18 definitions and the workflow, matching nine names, descriptions and instructions. Existing SQL 001–010 unchanged. The 33 acceptance statements match `5482fa8`.|No ZIP or local environment file in ordinary branch, tag or remote-tracking history. The only value matches were an empty public assignment label in `.env.example` and four historical versions. No remaining known credential or common token pattern matches. See [scan limits](security.md).|

## Corrections and independent review

The initial checks and specialist sequence are recorded below. Independent `etc-privacy` and `etc-verification` follow-ups identified duplicate queue work, ambiguous demand totals, suppression bypasses, provider reservations lost on rollback, connection contention and miscounted eligibility. The application now keeps demand confirmation separate from service assignment. It clears a positive judgment on false-positive review. Suppression covers phone formatting and reviewed social aliases. Email validation requires a complete recipient. Channel evidence, age and eligibility are checked again through draft creation, review and mailbox processing.

The first integration around 014 closed a shared test lead, and a rebuild read an unfinished test fixture. Separate fixtures and a complete build input resolved the failures. The first 016 run passed 58/59 because the expected channel count was still three after adding two legacy cases. Correcting the setup and adding path and address regressions yielded 60/60 before the final two qualification checks. Recovery passed again through 017. No existing migration was rewritten.

Concurrent quota checks exercised the last available request, pending reservations, delayed responses, rollback and the full connection pool. Three simulated 429 responses reached the local writer through the queue in 50 ms. The provider tests also cover timeouts, 402, invalid output, rotation and exhausted budgets. Offline generation covered four writing languages and six channels. The earlier CPU tone classifier smoke, registry, evaluation and rollback remain separate from generative training. No new cloud generation call was made. Vendor balances and hard billing limits are unverified.

Synthetic contracts covered Threads, Telegram chat and offsets, a media-only update followed by valid text, forum feeds, tutor Atom, and a token-protected inbound retry yielding one opportunity and two events. Live access is still incomplete. At that stage the Gmail field contained a placeholder and read-only authentication failed. See the later Gmail follow-up above. Mock IMAP append, MIME, stable Message-ID and retry checks passed. No real mailbox draft was created and no external message was sent.

### Final classifier review

Independent synthetic probes showed that requests for refunds, transport, course administration and gifts for teachers could be mistaken for learning demand. The two new test groups failed before correction. The first revision misread an Urdu inquiry about a certificate. Independent verification also found a conflict between sign-up questions and the advertising exclusion, a lost pronunciation request and unrelated courses taught in English. The final rules check the object of English course inquiries and exclude competing purposes at sentence level. The 14 focused qualification groups and 89 seeded phrases in 24 languages passed. The full suite then passed 62/62. A separate privacy review found no new permission bypass or raw reporting output. Small aggregate groups still warrant restricted access.

## Operational evidence and limits

The 24 hours ending 18 December at 10:50 PKT included 375 pilot runs, 38 failures and a 50,084.791-second gap during host sleep. Five containers reported zero restarts. PostgreSQL, web and worker were healthy after wake and the worker heartbeat resumed. No host power settings changed. The aggregate report rejected a future cutoff and correctly returned an 86,400-second gap for an empty day. Its read-only query excludes synthetic data. No tests ran against the pilot. The report at `544ab40` added source, language and need breakdowns. The counts reconciled with the totals for both measured days and an empty window. The final rules reproduced counts for all four historical windows.

The read-only replay found eight matches among 297 age-eligible records. Four had a service match. The stored review list contained 11 eligible records, including seven of those eight. Two older flagged records lacked a Demand classification and were removed from the report count. Earlier references to zero human confirmations are superseded by **unavailable** because 010 lacks an explicit positive decision field.

`node scripts/intent-report.ts` first measured 12 true positives, 18 misses, three false positives and 27 true negatives at `a9ef2df` on a blind SYNTHETIC set. At `d296911` this same set measured 14 true positives, 16 misses, two false positives and 28 true negatives. A fresh `etc-qualification` session supplied 60 additional SYNTHETIC examples without the code, prior samples or predictions. The frozen application identified six of 30 requests and rejected all 30 other posts in this second set. Together the two sets gave 90.9% precision and 33.3% recall. The other 184 examples informed earlier rule revisions. None of these results establishes production lead quality or a daily target. The [benchmark](benchmark-report.md) records each set and its first score.

---

## Earlier continuation QA · 17 December 2026

This section applies to the core changes at d4bd1db and the dashboard update at 7de7d87 on main. Prior entries below are historical records. The existing pilot on migration 010 remained running. No live database tests, credential changes, uploads, new discovery switches, deliveries or real mailbox drafts occurred.

|Check|Observed outcome|Scope and limits|
|---|---|---|
|Installation|Validated all 20 ZIP member names, sizes and regular file types. Nine TOML definitions match Claude names, descriptions, scope and prompt text. Installed 18 definitions and the workflow with exact-byte checks. SETUP.md remained in the ZIP.|Built-in specialist sessions read the installed role instructions. No claim that either extension dynamically reloaded them.|
|Host and build|Initial host install and build used Node 22.14.0. Repeated npm ci and npm run build through local Node 24.24.0. 203 packages installed. Final TypeScript, Vue and Vite build passed, main JS 124.91 kB and 49.19 kB gzip.|Local Node toolchain under ignored .work. No system-wide runtime replacement.|
|scripts/test.ps1|First integrated 33 checks passed, then 38, then **39/39** with zero failures or skips in 20,066 ms reported by Node on the final dashboard rerun.|Disposable Compose etc_test only. Count includes nested subtests. Independent of the 33 acceptance criteria.|
|scripts/browser-test.ps1|**3/3** Chromium journeys. Overview, quota dialog and drawer axe scans reported zero violations. Tested six tabs, keyboard focus, channel permission, approvals, rejection, revoke, removal and contacted history, service matching, duplicate display, API errors and event-stream reconnect.|Synthetic isolated etc_test. Inspected original and replacement overview images at 1440, 820 and 390, plus synthetic drawer before and after hiding overlapping toast. Changed copy for service review and configuration. The default update kept the old copy within tolerance, so an isolated wrapper forced refresh with --update-snapshots=all before review. Magenta regions mask time and status. After inspection, the comparison run passed in 46.3 s. The final run including quota and source health refresh passed in 50.6 s. The mobile quota dialog was inspected separately.|
|Docker recovery|Disposable copy of d4bd1db ran setup.ps1, start.ps1, restart-smoke.ps1, backup.ps1 and restore.ps1. Confirmed five services, healthy web, worker and PostgreSQL, migration marker, six services in the knowledge base, 39 source configurations and 2,159 queries. Four dumps verified against SHA-256 manifest. Restored one synthetic opportunity and 13 migrations.|Separate Compose project and volumes, port 45329, separate image tags and etc_test substituted for the application DB. Renamed the isolated test database before restoring into another etc_test. Discovery and training off, rules only. QA volumes removed. No destructive live restore or offsite test.|
|Scraper runtime|Original pip check reproduced pyppeteer 2 requiring urllib3 below 2 while extraction used 2.8.1. Rebuilt isolated fallback and main environments both passed pip check and import gates. Six Python cases passed.|No authenticated Facebook fallback run. The legacy dependency still needs isolation.|
|Instagram|All 84 historical evidence events had no dates. The first public read returned 24 items and zero dates. The detail endpoint returned a matching ID and code with a timestamp. After the bounded lookup, 24 items returned, three dated, zero fresh, zero accepted, zero persisted.|Read-only public checks with no credentials or mounted data. Never assigned retrieval time. Synthetic checks include offset, epoch seconds and milliseconds, malformed and future values, missing profiles, ranked pagination, identity mismatch, cap and 429.|
|Quality and dedup|24 language query patterns and additional positive and negative multilingual fixtures passed. SQL and TypeScript boundaries include exact age, one millisecond either side, invalid, future and missing timestamps. Concurrent duplicate runs produced one lead and one writing job. Original evidence expired without deleting its history.|[Actual 24-hour sample](benchmark-report.md) has 915 unique, 248 age-eligible and five revised matches. The pilot lacks a human confirmation count. Counted candidates are not proof of demand.|
|AI and offline writing|Valid variants and simulated timeout, 402, 429, exhausted quota and invalid response paths pass. Queued 429 fallback took 68 ms on the last run. Four offline languages and six channels tested. Model smoke passed with repeated, synthetic examples. Registry evaluation and rollback passed.|Gemini model metadata, Groq catalog, OpenRouter key and model catalog returned 200. Groq's encoded single-model path returned 404, so its active model was checked in the list. OpenRouter reported a free account and zero listed prompt/completion price. Earlier generation evidence is dated below. No new generation calls or Mistral activation.|
|Gmail|An earlier read-only connection failed because the field contained a variable assignment label. The candidate now treats that as unconfigured. IMAP test double verifies MIME, draft lookup, append and retry. Local approval edits, rejection, channel state and link guards tested.|No live mailbox mutation. Authentication later passed. A remote copy still requires a permitted, approved email.|
|Security and dependencies|scripts/audit.ps1 passed 31/20/25 register entries, zero reported npm vulnerabilities, excluded runtime absent. Git ignored local configuration and ZIP. Local value and pattern scan of project files and branch/tag/remote history found no matching credentials after classifying the public configuration label.|See [security review](security.md) for the private workspace capture, limits and risks. No penetration test, independent provider billing certification or image CVE inventory.|

## Review and corrections

The coordinator used etc-discovery, etc-qualification and etc-runtime first. etc-drafts, etc-dashboard and etc-backend followed for the remaining code and tests. etc-privacy and etc-verification independently reviewed the patch. No more than three specialists worked simultaneously. The training specialist was unnecessary for the existing CPU smoke.

The first recovery build failed because a helper prevented TypeScript from narrowing the Serper key. Fixed the guarded assignment and repeated recovery on 012 and 013. Privacy findings led to constrained container environments, guarded reader URLs, explicit profile permission, suppression alias checks, synthetic isolation, quota reservations and a shared lifetime Jina ceiling. Verification also caught duplicate writing jobs during reassignment and a historical cutoff error in the report. Corrected and retested. Offsite backup now requires an explicit switch.

The release decision uses [all 89 statuses and the original 33 gates](requirements-traceability.md). Tested locally, with live rollout outstanding.

---

# Local QA record · 15 December 2026

## Release results

The final isolated Compose suite ran 13 tests with 13 passes, zero failures, zero skips and 4,314.54 ms reported by the Node test runner. Build and database startup time are additional. The production build ran tsc, vue-tsc and Vite. The final main JS bundle was 232.06 kB, 72.55 kB gzip. The standard Compose stack reached healthy for PostgreSQL, web and worker.

|Area|Executed evidence|Boundary|
|---|---|---|
|Schema, API, CRM|Applied migrations twice in test. Login, unauthorized access, state, permission, draft, approval, suppression, synthetic contact block, deletion and logout exercised.|No real contact made.|
|Discovery|CSV, URL validation, pinned source helpers, platform payloads, RSS and Atom. A fixture ran through the scheduler, normalization, classification, dedup and checkpoint. Missing query recorded as a dead job, state still accessible.|Social APIs simulated. A live public software release feed returned ten entries. No social credentials used.|
|Intent and clustering|24 language query patterns, independent request examples, stale and negative cases, score weights, no service for general practice, exact digest, canonical URL, external ID and near-text dedup.|No human-labeled accuracy estimate.|
|Providers|Mocked valid outputs, invalid output rejection, configured caps, paid variant rejection and HTTP 429 with long Retry-After. Rules tested for four languages and six channels.|No external AI requests.|
|Worker resilience|Forced an expired lease, verified reprocessing, tested idempotent job submission and source failure. Stopped and restarted actual containers.|No worker kill during an external request.|
|Models|Synthetic CPU fit and evaluation, explicit deployment and rollback in test DB. Optional training container read and wrote fixture files without network.|Toy classifier only.|
|UI|One Chromium end-to-end test passed, including navigation through the 22 primary screens, synthetic workflow, approval and deletion. Axe reported zero WCAG A/AA violations in the tested overview. Screenshot comparisons at 1440, 820 and 390 CSS pixels passed. Final comparison took 31.8 s including setup.|No exhaustive keyboard or assistive-technology audit. Phone and tablet dimensions are emulated.|
|Backup|Four exports created and a checksum-verified full dump restored separately. Latest recovered database restore_20261215181955234 had four migrations, six knowledge entries, 96 query or feed rows and zero sessions. Live data had zero opportunities.|No populated production corpus, encrypted or offsite recovery test. Destructive live replacement not executed.|
|Persistence|After stopping all three services, the migration digest and service and query counts matched. Successful authenticated read after restart.|A local stop/start check cannot establish a long-term uptime guarantee.|
|Supply chain|npm audit reported zero known vulnerabilities on the successful rerun. Runtime dependency scan found no excluded model server. Direct comparison found all 31 supplied GitHub URLs. Git ignored secrets and backups. Local secret-value scan matched no project source file.|No image CVE scan or penetration test.|

## Re-verification · 16 December 2026

Docker Desktop failed to start because its WSL data folder setting pointed to D:, which no longer exists. The folder is now on E:. The setting was corrected outside the project. Docker's old disk was empty, so images were rebuilt and the local database volume was recreated from migrations. The 15 December backups remain under backups.

|Command|Result|
|---|---|
|scripts/test.ps1|13 of 13 passed in Compose, including the all-providers-exhausted fallback (queued 429 fallback 30 ms).|
|scripts/audit.ps1|11, 20 and 25 repository entries with dispositions. No excluded runtime. .env.local ignored. npm audit: 0 vulnerabilities.|
|scripts/browser-test.ps1|1 of 1 passed. Screenshots matched at three widths. Axe found no violations on the overview.|
|scripts/start.ps1|postgres, web and worker healthy.|
|scripts/restart-smoke.ps1|Persistence digest matched after restart. Authenticated read returned 6 services, 96 queries, 18 sources and zero opportunities.|
|scripts/backup.ps1|Created backups/20261216-163951-424.|

Light theme: the browser test now switches themes, reloads, checks that the choice persists, compares a 1440 px light baseline and runs axe on it. Both themes reported zero WCAG A/AA violations on the overview. All four baselines were regenerated because the header gained a theme button, inspected, then compared on a separate passing run.

The host had Node 22.14, which cannot run .ts files by default. scripts/common.ps1 now sets the type-stripping flag on Node below 22.18, and browser-test.ps1 loads it. Containers still use Node 24.

## Simple dashboard rebuild · 16 December 2026

The owner asked for a simpler, dark-only dashboard. Login, settings, source management, permission recording and the light theme were removed. The new screens are Overview (leads by source, by country, last 14 days), Leads, WhatsApp, Social DMs, Gmail drafts and Contacted. Contacts are taken only from the person's own public post or author profile. Phone numbers count only in international + format, and the country comes from the phone's country code, never from a name or language. Each contact gets a rules-written draft (cloud AI is used when keys exist). WhatsApp opens wa.me with the message filled in. Email goes into the Gmail Drafts folder over IMAP when GMAIL_APP_PASSWORD is set, otherwise it opens a pre-filled Gmail compose window. Nothing is sent automatically. Delete hides the lead everywhere except Contacted and suppresses its contacts.

|Command|Result|
|---|---|
|scripts/test.ps1|15 of 15 passed. New: contact extraction and links, Gmail header-injection guard, and the full tab flow (WhatsApp tab, country from phone code, draft, contacted, delete, suppression on rediscovery). List API about 11–38 ms in the test container.|
|scripts/browser-test.ps1|1 of 1 passed. Overview baselines regenerated and inspected at 1440, 820 and 390 px. Synthetic lead flow through WhatsApp, Gmail drafts, Contacted and Delete. Axe: zero violations on the overview and the open lead panel.|
|scripts/audit.ps1|11, 20, 25 entries with dispositions; 0 vulnerabilities after adding libphonenumber-js (MIT), imapflow (MIT), simple-icons (CC0).|
|Live list timing|/api/list on the running stack: 7–18 ms per request (empty database).|

Not verified: SearXNG runs in the stack, but from this machine every engine (Google, Bing, DuckDuckGo, Qwant, Yahoo, Brave) timed out or refused inside SearXNG, while direct downloads from the same container succeeded. No real lead has been collected yet. Bluesky and Reddit now need free account credentials, because both returned HTTP 403 to anonymous requests. Gmail draft saving has not run against the real mailbox (no App Password yet).

## No-login sources and request precision · 16 December 2026

Added Mastodon (public hashtag timeline on mastodon.social), Lemmy (lemmy.world search) and Bluesky public search (api.bsky.app). None of them needs an account. Added a Tavily web search adapter for a free key, limited to one call every 48 minutes (about 900 of the 1,000 free monthly credits). Migration 006.

Live result on the running stack: the first runs returned 24 Bluesky posts, 25 Lemmy posts and 40 Mastodon posts. The classifier marked 13 of them as requests. A manual read showed that all 13 were false positives: people talking about English teachers, a Cuban economy article and Māori news. The rule now needs the request word ("need", "looking for"…) to be the writer's own (I/we/my/our, or opening a sentence). What is asked for must follow in the same sentence. Conditional "I'd need" does not count. A re-check of the 16 real posts flagged so far rejected all of them, marked "Rejected" with a reason and nothing deleted. Positive checks still pass, for example "Looking for an English tutor for my daughter", "We are looking for a business English trainer for our team", Spanish and Japanese requests. Four synthetic versions of the real false positives were added to the negative tests.

|Command|Result|
|---|---|
|scripts/test.ps1|15 of 15 passed, twice in a row. Fixed a flaky fixture: a random ID starting with digits was glued onto the test phone number. The API test now allows extra worker turns because no-key sources are scheduled too.|
|scripts/browser-test.ps1|1 of 1 passed. Overview baselines regenerated after inspection (the source panel now lists Mastodon, Bluesky and Lemmy).|
|scripts/audit.ps1|0 vulnerabilities.|

Not verified: Tavily against the real service (no key yet). Mastodon hashtag posts so far are mostly teachers advertising, so they yield few requests.

## Critical fallback

A queued writing request used three configured mock accounts. Each returned HTTP 429 with a one-day retry interval. The local model was unavailable. The rules writer saved a draft and the worker marked the job done in **55 ms** on the final isolated run. An earlier host run took 169 ms. A second pure router test forced a local inference exception, verified provider order and checked the result against the deterministic body. The job did not sleep for a reset.

## Commands executed

Run these from the project root. The setup script generated ignored local credentials. Docker test and browser commands use isolated databases. The restart script interrupts the local service temporarily. The browser baselines were generated during development, visually inspected and then compared on a separate run. Paths below use the project’s Windows shell.

```powershell
git init
git --version
docker --version
docker compose version
wsl --status
powershell.exe -NoProfile -File scripts/setup.ps1
npm.cmd run build
node_modules\.bin\playwright.cmd install chromium --only-shell
powershell.exe -NoProfile -File scripts/test.ps1
powershell.exe -NoProfile -File scripts/start.ps1
powershell.exe -NoProfile -File scripts/diagnose.ps1
powershell.exe -NoProfile -File scripts/browser-test.ps1 -Update
powershell.exe -NoProfile -File scripts/browser-test.ps1
powershell.exe -NoProfile -File scripts/model-smoke.ps1
powershell.exe -NoProfile -File scripts/facebook-fixtures.ps1
powershell.exe -NoProfile -File scripts/restart-smoke.ps1
powershell.exe -NoProfile -File scripts/backup.ps1
$dump = (Get-ChildItem backups/*/full.dump | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
powershell.exe -NoProfile -File scripts/restore.ps1 -Dump $dump
docker compose --env-file .env.local ps
node --env-file=.env.local scripts/verify-local.ts
npm.cmd audit --audit-level=moderate
powershell.exe -NoProfile -File scripts/audit.ps1
git check-ignore .env.local .work/spec.txt backups/20261215-181944-082/full.dump
```

The public feed smoke used the live HTTP adapter without database storage.

```powershell
node --input-type=module -e "import {adapter} from './src/adapters.ts'; process.env.RSS_URL='https://github.com/microsoft/playwright/releases.atom';process.env.ALLOWED_FEED_HOSTS='github.com';const a=adapter('rss');const r=await a.discover({phrase:'',lang:'en'});console.log('Public software release feed, no saved records',r.items.length,a.getMetrics());"
```

## Earlier failures and corrections

The first browser binary revision was missing. Installed the matching Chromium shell. Some deep links returned 404, so site inspection used in-app navigation. The first full Facebook archive transfer timed out. Pinned source retrieval and checksum checks succeeded on retry. The five Facebook helper probes passed with no network in the test containers. Some upstream Python sources emitted invalid escape warnings.

First passes exposed French teacher vocabulary, Turkish dotless letters and Korean normalization gaps, an unavailable Inter CSS subpath, a PostgreSQL date alias error, a nullable-view lock and failure logging with a deleted query. Fixed these and reran tests. Isolated databases and an explicit detail-screen wait removed interference from earlier failed synthetic tests. Chart date labels were corrected at phone widths. One audit invocation exited nonzero during concurrent checks. A separate rerun of scripts/audit.ps1 returned exit zero and zero vulnerabilities. The final regression suite also covers near matches and general practice without workplace intent.

[Desktop](screenshots/overview-1440.png) · [Tablet](screenshots/overview-820.png) · [Phone](screenshots/overview-390.png)

## Qualified-only, live updates and owner scrapers · 17 December 2026

The dashboard and lists now count only qualified leads (genuine request and score at or above the threshold). A qualified lead, or a new draft for one, sends a Postgres notification; the server streams it on /api/live and open dashboards reload within half a second and show "New lead found". The leads test opens the stream, imports a SYNTHETIC lead and requires the event.

The owner authorized running their GitHub scrapers with their own accounts and cookies. They run in a separate scrapers container (pinned package versions and commits; no published port; secrets folder mounted read-only). Proxy rotation, CAPTCHA solving and OpenAI analysis are not used.

|Source|Repository|Live check|
|---|---|---|
|DuckDuckGo (also Bing, Google, Yahoo, Mojeek)|deedy5/ddgs|8 results for a sample query inside the container. Brave is excluded because its hostname does not resolve from this network.|
|Instagram hashtags|omkarcloud/instagram-scraper (local API)|12 posts for #learnenglish with author profile links, no login.|
|X communities|omkarcloud/twitter-scraper (local API)|Not run: needs X_COMMUNITIES ids.|
|Facebook search and groups|XD-MHLOO/facebook-gql-scraper, kevinzg/facebook-scraper fallback|Not run: needs FACEBOOK_COOKIES.|
|Reddit|misterzaidxpy/reddipy|Not run: needs REDDIT_SESSION.|
|X search|proxidize/x-scraper (Playwright Chromium)|Not run: needs X login.|
|Google|Serper or ScrapingBee HTTP API|Not run: needs a key.|

First live runs failed because the bridge sent null for empty fields and the item schema allows missing, not null; fixed by omitting empty fields. A YouTube fixture regression (its response also has an items list) was caught by the fixture test and fixed. scripts/test.ps1 15 of 15, scripts/browser-test.ps1 1 of 1.

## Free-tier search APIs, Apify, page readers · 17 December 2026 (afternoon)

The owner supplied keys for the services below; all are stored only in .env.local. Each key was first checked against a free status endpoint where one exists (SerpApi 250/month, Tavily 1,000/month, Firecrawl 1,400 credits, ScrapingAnt 10,000, SearchApi 100 once, Apify $5 limit, OpenRouter free tier, Cloudflare token active, GitHub push allowed). Every paid-capable source has `source_configs.monthly_cap` (migrations 008 and 009); the scheduler skips a source once this month's runs reach it.

|Source|Live result through the worker|Monthly cap|
|---|---|---|
|Exa|10 results|280 runs ($10 one-time credit)|
|SerpApi (google, bing, duckduckgo, yahoo in turn by hour)|11 results|240 of 250|
|SearchApi|valid response, 0 results last week for the sample phrase|30 (100 once)|
|You.com|20 results|280|
|Jina search|10 results|280 (10M tokens once)|
|Firecrawl search|10 results, 1 qualified|280|
|Crawl4AI search|11 results, 1 qualified|480|
|context.dev search|20 results|390|
|Hacker News (Algolia, no key)|3 results|none|
|Stack Exchange English Language Learners (no key)|6 results|none (300/day per IP)|
|Apify Facebook posts (scraper_one)|18 results, 2 qualified; $0.095 per run|20 runs|
|Apify LinkedIn posts (harvestapi, no cookies)|20 results; $0.04 per run|40 runs|
|Apify X posts (kaitoeasyapi)|20 results; $0.003 per run|280 runs|

Apify also stops once Apify's own monthly usage reaches APIFY_BUDGET_USD (4.5) and each run passes maxTotalChargeUsd=0.10. Total Apify spend during testing: $0.28.

Page readers (src/reader.ts) read a page only when a search-engine snippet is under 400 characters and mentions English, at most 3 per batch. Order: trafilatura (local, free) → Jina → ScrapingAnt → Scrapfly → Crawl4AI → context.dev → Firecrawl, each capped per month in api_usage. All seven read a Wikipedia page live.

Found during live runs: a TEFL.com job advert qualified as a lead; the classifier now rejects job adverts (hourly pay, contract, vacancy, send your CV), with two SYNTHETIC test cases. 4 of the 5 qualified results are real requests, e.g. a Facebook group post looking for an English teacher for a small group of working adults. Parallel DNS lookups timed out inside Docker when 13 sources ran at once; the worker runs one job at a time, and DNS and request timeouts were raised to 8 s and 30 s.

LLM writers: Gemini (gemini-3.1-flash-lite), Groq (openai/gpt-oss-20b) and OpenRouter (z-ai/glm-5.3:free) returned valid JSON. Mistral returned 402 (free Experiment plan not activated); it is supported but not in CONFIRMED_FREE_PROVIDERS. Cloudflare R2 answered "enable R2 in the dashboard"; scripts/backup.ps1 uploads when it is enabled and keeps the local copy either way. YouTube is disabled and its adapter removed at the owner's request.

scripts/test.ps1 16 of 16 (new: reader cap and fallback test, fixtures for all 13 sources).

## Facebook account and age rule · 17 December 2026 (evening)

Owner rule: social posts at most 24 hours old, everything else at most 7 days. `fresh()` in src/adapters.ts drops older items before classification. A social post without a date is dropped. An undated web result is kept only from APIs that already filter to the past week server-side (Serper/Google, SearXNG, DuckDuckGo, SerpApi google/duckduckgo, SearchApi, Tavily, Exa, Firecrawl, You.com). Queries also ask for the window: Bluesky `since`, Hacker News and Stack Exchange last 24 h, Apify LinkedIn `24h`, Apify X `since_time`, SearXNG `time_range=week`. SerpApi no longer rotates to Bing and Yahoo (no dates, no week filter). Crawl4AI search is disabled (migration 010) because its results never carry dates; it remains a page reader. Classifier stale cutoff 60 → 7 days. Applied to existing leads: 23 of 30 qualified leads were too old and are no longer shown; 7 remain.

Facebook (owner's own account, cookies in secrets/facebook.json): post search returned 25 posts, 2 under 24 h, 1 qualified ("Need online teacher for English", posted that morning). Group search found 72 English-learning groups; all 72 readable; 66 had a post in the last 24 h and are in FACEBOOK_GROUPS. The scrapers read 10 groups per hourly run in rotation, 10 posts each (live: 50 posts, 26 under 24 h). facebook-gql-scraper discovers Facebook query ids once (about 3 minutes) and caches them on the new scraper-state volume. A single unreadable post or group is now skipped instead of failing the run.

scripts/test.ps1 17 of 17 (new age-rule test), scripts/browser-test.ps1 1 of 1, scripts/audit.ps1 pass.
