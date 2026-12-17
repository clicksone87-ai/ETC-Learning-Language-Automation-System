# Continuation QA · 17 December 2026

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
|Quality and dedup|24 language query patterns and additional positive and negative multilingual fixtures passed. SQL and TypeScript boundaries include exact age, one millisecond either side, invalid, future and missing timestamps. Concurrent duplicate runs produced one lead and one writing job. Original evidence expired without deleting its history.|[Actual 24-hour sample](benchmark-report.md) has 915 unique, 248 age-eligible and five revised matches, zero human confirmations. Counted candidates are not proof of demand.|
|AI and offline writing|Valid variants and simulated timeout, 402, 429, exhausted quota and invalid response paths pass. Queued 429 fallback took 68 ms on the last run. Four offline languages and six channels tested. Model smoke passed with repeated, synthetic examples. Registry evaluation and rollback passed.|Gemini model metadata, Groq catalog, OpenRouter key and model catalog returned 200. Groq's encoded single-model path returned 404, so its active model was checked in the list. OpenRouter reported a free account and zero listed prompt/completion price. Earlier generation evidence is dated below. No new generation calls or Mistral activation.|
|Gmail|Authenticated read-only connection attempt failed before mailbox listing. The field contains a variable assignment label. The candidate now treats that as unconfigured. IMAP test double verifies MIME, draft lookup, append and retry. Local approval edits, rejection, channel state and link guards tested.|No live mailbox mutation. A remote copy can only be verified with a valid credential and separate authorization for a real draft.|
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
