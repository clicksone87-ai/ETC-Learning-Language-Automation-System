# ETC delivery progress

On TAKE OVER start with [the workflow](docs/etc-agent-workflow.md) and [the latest checkpoint](HANDOFF.md). Prior entries are dated historical observations.

17 December 2026, Codex takeover. Installed nine matching project agent pairs. Live database reports migrations 001–010. Independent revalidation in progress.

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
## BLOCKED OWNER INPUT (current)
Still needed: GMAIL_APP_PASSWORD (if not yet valid), REDDIT_SESSION cookie, X login, X communities, REDDIT_SESSION. Mistral: activate the free Experiment plan in the Mistral console, then add mistral to CONFIRMED_FREE_PROVIDERS. Cloudflare: enable R2 in the dashboard and create the private bucket etc-backups. Expiring: Facebook cookies, reddit_session, ScrapingBee trial, Serper (2,500 once), SearchApi (100 once), Exa ($10 once), Jina (10M tokens once), the 7-day Crawl4AI pass key if the email was not verified. Scrapfly allows extra paid usage on its project setting: set a budget limit of 0 in the Scrapfly dashboard. Keys were pasted in chat: rotate any that should stay private.
## HANDOFF (Claude Code ⇄ Codex)
The owner switches between Claude Code and Codex when either nears its usage limit. Whoever picks up: read this file, then docs/requirements-traceability.md, then continue NEXT. Verify with scripts/test.ps1, scripts/browser-test.ps1 and scripts/audit.ps1 (run through Bash or without output redirection; Windows PowerShell 5.1 turns Docker progress into errors when redirected). Docker Desktop's WSL data folder is E:\DockerDesktopWSL. Do not re-add a login.
## IN PROGRESS
The local pilot is available on loopback. Production validation has not started.
## BLOCKED OWNER INPUT
Live platform and model tests require approved accounts, allowed source scope, billing-disabled keys and an owner-approved pilot. No external sending or paid services enabled.
## BLOCKED EXTERNAL
Platform app review, quota and feed access are unverified. Some company deep links returned 404. No supported NVIDIA device was detected. No daily opportunity volume has been measured.
## FAILED
Earlier build, query, worker and browser failures were corrected. See docs/testing-report.md. No unresolved failures in the executed final suites. This does not establish live source or generative model readiness.
## NEXT
With owner-approved input, compare actual source yield, review false positives by language and validate service translations. Evaluate multilingual embedding matching, optional restricted CRM integration and a licensed generative adapter on suitable hardware. See docs/requirements-traceability.md for every open boundary.
