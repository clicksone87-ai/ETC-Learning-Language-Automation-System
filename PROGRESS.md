# ETC delivery progress · 19 December 2026

On TAKE OVER read [the workflow](docs/etc-agent-workflow.md) and [current checkpoint](HANDOFF.md) before editing. Earlier dated entries below describe older builds.

## Reviewed replies and discovery · 19 December 2026

Release 439ff1f is live on migration 022. **Leads** can now record a permitted contact or a manual reply on the exact original post. Drafts use the requested topic, and approval remains separate from sending. Changed discovery searches, removed opaque Google redirects from future matches and hardened Facebook errors and Instagram publication-date handling. All 40 languages remain enabled. Local status reporting continued during the change.

The build, 145 isolated application tests, 15 scraper tests, four browser tests, audit and live checks passed. See [testing](docs/testing-report.md), [benchmarks](docs/benchmark-report.md) and [source and mailbox status](docs/lead-operations.md). At 19:19 PKT 25 candidates were open and 12 met automated checks in the last 24 hours. Nineteen had review links, seven had unverified profiles, none had permission. The 250/day target remains unmet. Existing evidence score remains 31/33.

## Evening verification · 19 December 2026

Checked all four scheduled reports through 18:49 PKT against the local log. The latest counts matched the live dashboard at 25 open and 12/250 in 24 hours, with zero confirmed and zero contactable. All 13 containers were running. Updated the [HR summary](docs/hr-update.md) with the final 144 automated test results and the live snapshot.

## Half-hourly lead updates · 19 December 2026

At 16:55 PKT, the live dashboard showed 19 open candidates, up one. In the last 24 hours six candidates met the automated checks against a target of 250. None had reviewer confirmation or a permitted contact channel. The 16:54 PKT report counted 22 discovery runs in 30 minutes with no recorded failures. All 13 containers were running. Collection and delivery settings are unchanged.

The signed-in Windows account runs `scripts/watch-leads.ps1` from the Startup shortcut `ETC Lead Updates.lnk`. It calls `scripts/lead-update.ps1` every 30 minutes starting at 17:19:38 PKT. Reports use Windows notifications and local files `.work/ETC-leads.md` and `.work/ETC-leads.csv`. The timer writes `.work/ETC-report-status.json`. The computer must be awake and signed in, with Docker available for live totals. A missed interval produces a single update on return. To end only these reports, create the empty file `.work/end-lead-reports` and remove the shortcut from the current user's Startup folder. Neither action changes the worker.

## Afternoon yield review · 19 December 2026

Release 7ed0620 is live on 021. All 40 planning languages are distinct, including after a delayed provider retry. The first Tavily basic search returned 20 records, nine new and zero qualified. The retired Apify X actor cannot consume new reservations. SearXNG remains subject to the Google challenge. Qualification recognizes more explicit requests in nine languages. The unchanged daily sample retained five candidates and no usable contact. The [first-party import](docs/learner-enquiries.md) needs a genuine form export to run. No public changes or external messages.

Build, 131 application tests, 10 scraper tests, three Chromium tests, audit, image parity and live dashboard checks passed. See [test evidence](docs/testing-report.md) and [volume and quality](docs/benchmark-report.md). The original evidence score remains 31/33. No live recall or throughput improvement is claimed.

## Overnight discovery · 19 December 2026

Application ee83a7f is live on 021. Provider-managed AI mode is enabled locally for confirmed free accounts. Gemini and Groq ranked phrases for 27 languages combined. OpenRouter returned HTTP 429 twice. Local multilingual search rotation continues across 40 languages. Corrected the six-hour singleton delay, SearXNG wrapper parsing, provider wait handling and dashboard reporting. The library contains seven regional tutoring-board links. The Windows helper requested idle sleep prevention only while on AC through noon PKT on 19 December. Docker services run independently. No message was sent.

The [04:17 PKT cohort](docs/benchmark-report.md) produced 554 unique observations, five machine-qualified candidates against 250, zero live confirmations and zero permitted contacts. Gmail Drafts was empty. No claim of verified volume or uninterrupted 24-hour operation. The [test report](docs/testing-report.md) records build, 117 Node tests, 10 Python tests, three browser tests, audits and backup checks. See the [remaining source gaps](docs/lead-operations.md) and [HR summary](docs/hr-update.md). The acceptance score remains 31/33 with the existing evidence caveats.

## Expanded source checks · 19 December 2026

Application 71d992c runs on migration 020. The build, final 110/110 Node tests, 10/10 scraper tests, 3/3 isolated dashboard tests and npm audit passed. The resource library and dashboard were also checked live. Added four owner-authorized public tag feeds, an isolated [reference library](http://127.0.0.1:4318/), clearer UI feedback for Gmail and WhatsApp, direct request matching and checks against explicit refusals, ads and unverified feeder contacts. Reviewed the three related GitHub projects without modifying them. Source credentials and the 250 daily target were preserved. Publication ages are still seven days for social posts and up to 14 for other web content. The latest comparable 24-hour sample showed 400 unique observations, four current candidates and zero confirmed or permitted. See [actual results](docs/benchmark-report.md), [platform setup](docs/lead-operations.md) and [test evidence](docs/testing-report.md).

## Provider waits · 19 December 2026 at 00:19 PKT

Local application ddc505e on unchanged migration 019. The worker now respects provider wait hints, preserves longer pauses, coordinates shared accounts and limits reader requests to one 20-second network budget per page. An explicit origin refusal ends enrichment. No proxy, new account or new collection permission. [Source choices and inputs](docs/source-connectors.md) and [test evidence](docs/testing-report.md) are current.

The latest mixed-version 24 hours produced 324 unique records and four current machine-qualified candidates, zero confirmed and zero contactable. Windows standby interrupted overnight collection. At 00:19 PKT all five services were running, with 13 current records overall and zero Gmail jobs. The first priority for broader coverage is permitted, dated learner request feeds. The next continuous 24-hour sample must exclude standby gaps. The 250 target remains unproven.

## Wider searches · 18 December 2026 at 14:43 PKT

Owner policy now allows social evidence for seven days and other web results for up to 14 days. This overrides the original agent archive on freshness. Daily yield still uses first discoveries in the previous 24 hours. `9d7c694` applied 019 and added 16 European languages, native exam and workplace queries, and search priority for Spanish, Portuguese, Italian and Arabic. `919b0cc` refines regional wording and recruitment exclusions. Worldwide targeting, monthly caps, suppression and human approval remain unchanged.

The new limits restored three stored records, bringing the initial dashboard count from 10 to 13, with no confirmed or contactable candidates. The first live runs included Italian, Norwegian, Czech and Spanish. The 250 daily goal remains unproven. Final Node build, 83 automated tests, nine Python tests, three browser checks, npm audit, both pip checks, backup validation and live browser smoke passed. See [results](docs/testing-report.md), [search scope](docs/lead-operations.md) and [comparison](docs/benchmark-report.md).

## Free accounts and search recovery · 18 December 2026 at 14:13 PKT

`9ff98e6` is deployed on 018. The owner confirmed free allowances. The private configuration permits 15 search, actor and reader identifiers and four writing providers. Billing remains unchanged. Local limits, offline fallback, contact permission, retention and schedules remain in force. X recovered after a request format fix. SearXNG recovered on Google and Naver. DDGS has a working fallback but the direct engine returned a challenge. Cloudflare verified the account token. R2 is inactive. Reddit, Threads and Telegram still need approved connections.

The dashboard now explains source access, request failures and timing. At 14:11 PKT the previous 24 hours had ten eligible candidates, zero confirmed and zero permitted. No Gmail job was queued. No additional qualification came from the first 16 runs after free-account activation. Node build, 77 isolated tests, 3 Playwright checks, eight Python tests, npm audit, both pip checks and live smoke passed. See [verification](docs/testing-report.md), [what to connect](docs/lead-operations.md) and [yield](docs/benchmark-report.md).

## Worldwide search update · 18 December 2026 at 13:36 PKT

`cfccf26` runs locally on 018. The [current report](docs/lead-operations.md) supersedes earlier dashboard, access and target statements. The goal is 250 qualified candidates per rolling day. As of 13:33 PKT, ten stored candidates were eligible, zero reviewer confirmed and zero permitted. The current rules matched six on replay. All ten lacked country evidence. No external message or live Gmail save occurred.

Node 24 install and build, 75 isolated tests, eight Python fixtures, three Chromium journeys, three accessibility scans, two Python dependency checks and audit passed. Playwright verified the updated live overview, refresh, six tabs, 38 operations entries and event stream. Pre-update backup passed four hashes. All 1,237 opportunities, 1,434 events, 28 channels and 28 drafts survived the switch. Only the two verified Apify search IDs are on the free-source list. The worker checks their plan before dispatch. Remote writing and unconfirmed metered services are off.

The three specialists started and left partial work after workspace credit errors. The coordinator integrated and finished the edits and tests serially. No independent specialist sign-off for this update. See the [testing record](docs/testing-report.md) and [remaining inputs](docs/lead-operations.md).

At 13:41 PKT, nine live attempts on 018 had found 31 dated items, all stale. The Chinese web retry reported unavailable engines. Tamil Facebook search completed empty. The 24-hour contact check at `3ba123e` found eight records containing contact hints and no qualifying learner request among them. No live mailbox write. Post-upgrade backup passed all four hashes. See the [API report](docs/lead-operations.md).

## Earlier deployment · 18 December 2026

The owner initially deferred Gmail during deployment. The local upgrade finished after the original noon deadline. Application `10caf3d` is running at [localhost:4317](http://localhost:4317). Web applied migrations 011–017 at 12:10 PKT. On the original volume, all 1,233 opportunities, 1,429 evidence records, 28 drafts and 28 channel decisions survived. Only migration and usage records changed in an aggregate comparison of the original columns of all 46 tables before worker startup. The existing authorized discovery schedule resumed. Cloud writing and unconfirmed metered sources are off. The private file retains the original provider selections as comments, with the invalid Gmail label cleared.

**Gmail at 12:47 PKT.** After the owner provided the credential, the host and the recreated worker each opened Gmail Drafts read-only and counted zero messages. Worker and Gmail configuration heartbeats were current. All 28 pending drafts were social. ETC had zero email channels and zero Gmail jobs. The credential stays in the protected, ignored local configuration. No mailbox changes or email delivery.

**Verification.** Node 24.24.0 install and build passed. The isolated suite passed 63/63, including the new busy worker heartbeat check. All three Chromium journeys, three focused accessibility checks, audit and disposable restart and restore passed. Protected local backups on both sides of the upgrade passed eight SHA-256 checks. Each new Windows backup is restricted to the executing account and SYSTEM. The final helper at `e78e6e6` prevents overlapping backup paths. Isolated same-timestamp, failure cleanup and recovery checks passed. No real data was restored or uploaded. See the [deployment checks](docs/testing-report.md).

**Current review state.** At 12:11 PKT the dashboard showed 15 open candidates, zero positive reviewer decisions and no permission-cleared channels. The upgrade kept 25 historical references pending evidence and blocked three invalid social references. By 12:17 PKT six scheduled runs completed without a failure. One dated Mastodon observation reached scoring and storage. It did not qualify. By 12:23 PKT nine runs had finished with no failures and no new qualifications. Full-day reviewer coverage starts only after 24 hours on 017. [Measurement limits](docs/benchmark-report.md) still apply.

## Earlier candidate on main

- At `5482fa8`, evidence supported **27 of 33 criteria (81.8%)**. At `d296911`, **31 of 33 (93.9%)** meet the same scope, including dated generation evidence for three providers. Requiring new live generations gives 28 of 33. Non-demand rejection and vendor billing protection remain partial. The [full matrix](docs/requirements-traceability.md) classifies all 89 requirements.
- `f7de1f7` installed nine validated specialist pairs. `d4bd1db` and `7de7d87` fixed date handling, isolated dependencies, added eligibility checks and exposed source health and quotas. Instagram recovered three dates from 24 public candidates, none within 24 hours. Six Python cases and two dependency checks passed.
- `3a1ee0a`, `1d907de` and `a9ef2df` add durable usage reservations, explicit reviewer confirmation and stronger checks on complete recipients, suppressed aliases, eligible drafts and connector retries. `45228d6` added gap and service counts. All seven SQL changes since takeover are additive. The live pilot was still on 010 at this checkpoint.
- [Verification](docs/testing-report.md) passed Node 24 installation and build, **62/62** isolated tests, **3/3** Chromium journeys, three focused accessibility scans, 31/20/25 repository checks, npm audit and separate Docker recovery through 017. Independent privacy and verification reviews led to corrections and repeat testing. The optional CPU classifier smoke passed. No custom generator was trained.
- [Pilot results](docs/benchmark-report.md) for 24 hours ending 18 December at 10:50 PKT show 1,014 unique observations, 297 age-eligible, 11 stored eligible and eight revised matches. Four matched services, two of them dated. All eight were labeled English. `544ab40` makes this breakdown reproducible. Human confirmations are unavailable. A nearly 14-hour gap coincided with host sleep. The pilot provides no support for 500 qualified leads a day.
- `d296911` separates course inquiries from purchases, administrative requests and unrelated subjects. All 89 seed phrases and 14 focused qualification groups passed. `eb22a9b` and `82741c9` preserve two independent SYNTHETIC evaluations. On the final application they found 20 of 60 requests with two false positives among 60 other posts. Combined recall was 33.3% and precision 90.9%. The newest set alone had 20% recall. Keep the first scores separate from regression results. Obtain independent human labels before making production claims.

## Current limits and remaining work

Local review, simulated saves and live read-only Gmail access pass. A live save still requires a permitted email channel and approval of a real draft. Reddit, direct X and several accounts and feeds require approved access. Some routes remain empty or unreliable. Mistral and R2 remain unverified. The deployment requires confirmed free access for metered routes. No paid service, new source, offsite transfer or sending was enabled. External billing remains unverified.

Review the source evidence, confirm genuine requests and record permission separately. A full day after the upgrade, compare source counters, host availability and actual decisions. Advanced generative work and model management screens remain separate. See [deployment](docs/deployment.md) and [handoff](HANDOFF.md).

## History from 15 December 2026
## DONE
Initialized the empty workspace and captured the requirements. Inspected company pages and the host. Documented the stack choice, all 31 supplied repositories and 25 new candidates.

Implemented Docker, PostgreSQL, authentication, 24 screens, authorized input paths, staged discovery jobs, scoring, evidence clusters, CRM, permissions, reviewable writing, quota handling and optional local tone selection.

Built and ran the local stack. All 13 isolated tests passed. Chromium checks passed at three widths. Verified the queued all-provider fallback, isolated training, restart persistence, separate database restore, source helper probes and dependency audit. Reports are under docs.
16 December: re-ran the Compose, audit, browser, restart and backup checks after repairing the host's Docker data folder setting. All passed. Host scripts now run on Node 22.14 as well as 24. Added the optional light theme with browser and accessibility checks. Removed the dashboard login at the owner's request; origin, host and header guards remain and are tested. See docs/testing-report.md.
16 December (later): rebuilt the dashboard as six simple dark tabs (Overview, Leads, WhatsApp, Social DMs, Gmail drafts, Contacted). Added contact extraction, country from phone code, auto drafts per contact, WhatsApp/Gmail/DM links, Gmail Drafts via IMAP App Password, contacted/delete, SearXNG container, Bluesky and Reddit credential login. Discovery on. Migration 005. 15/15 tests, browser and audit pass.
16 December (evening): no-login sources live: Mastodon hashtags, Lemmy search, Bluesky public search (api.bsky.app); Tavily web search adapter (TAVILY_API_KEY, capped at one call per 48 min ≈ 900/month). Migration 006. Request classifier tightened: the request word must be the writer's own and sit next to what is asked for; all 16 real posts flagged earlier were chat about teachers and are now Rejected. 15/15 tests twice, browser (overview baselines regenerated and inspected), audit pass.
17 December: dashboard shows qualified leads only and updates live (Postgres NOTIFY on qualified lead or new draft, /api/live event stream, toast). Owner authorized their GitHub scrapers with their own accounts: new scrapers container (scrapers/: ddgs DuckDuckGo, omkarcloud instagram hashtags and X communities, facebook-gql-scraper search/groups with kevinzg fallback, reddipy, proxidize x-scraper via Playwright; pinned). Google via Serper or ScrapingBee keys, else SearXNG. Migration 007. 15/15 tests, browser pass. DuckDuckGo and Instagram hashtags verified live without login; Facebook, Reddit session and X login paths untested (no credentials yet).
17 December (afternoon): owner keys added to .env.local. 13 new sources live and verified through the worker: Exa, SerpApi (google/bing/duckduckgo/yahoo by hour), SearchApi, You.com, Jina, Firecrawl, Crawl4AI, context.dev, Hacker News, Stack Exchange ELL, Apify Facebook/LinkedIn/X. Monthly run caps per source under each free allowance (migrations 008, 009); Apify also stops at $4.50 of the $5 credit. Page readers (src/reader.ts: trafilatura → Jina → ScrapingAnt → Scrapfly → Crawl4AI → context.dev → Firecrawl) read short search snippets, capped in api_usage. Gemini/Groq/OpenRouter writers on; Mistral supported. Job adverts now rejected. YouTube removed. R2 offsite copy in scripts/backup.ps1. 20 more owner repos recorded with dispositions. 16/16 tests, browser (overview baselines regenerated and inspected), audit pass.
17 December (evening): owner rule applied, social posts at most 24 h old, everything else at most 7 days (fresh() in adapters, migration 010). Facebook live with the owner's cookies: post search plus 66 active English-learning groups, 10 per hourly run. 17/17 tests, browser, audit pass.
