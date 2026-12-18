# Source connectors · 18 December 2026

The 017 upgrade retained the existing authorized discovery schedule. Metered services require a separate confirmation. The installed configuration currently uses no metered readers or search accounts. Google uses the local search fallback when configured. New installs start with DISCOVERY_ENABLED=false. Many database switches were seeded on by 005–009. Check source permissions and query switches through the API before enabling collection. The dashboard shows counts and latest errors. Open the header status for source health, retry times and AI quotas based on local usage. /api/state includes configuration gaps and run history.

|Route|Implementation|Evidence boundary|
|---|---|---|
|Facebook|Managed Page comments via Graph plus approved search and rotating groups. Legacy group fallback has a separate Python environment.|Search and groups recorded successes and failures. Sessions do not authorize unrelated groups.|
|Instagram|Graph media comments and public ranked hashtags.|Two ranked pages at most. Check up to three public details when dates are missing. Require matching ID and code. Unknown or future dates stay excluded.|
|Bluesky, Mastodon, Lemmy|Public search and tags with optional Bluesky account.|Recorded successes.|
|Reddit, X, Threads, Telegram|Reddit OAuth or approved session, X account or community IDs, Threads token and dedicated Telegram bot/chat.|Synthetic Threads and Telegram tests cover credentials, dates and checkpoint replay. The dedicated bot advances past media-only updates and ignores messages outside its chat. Live checks still need approved access. Apify X recorded HTTP 400.|
|Hacker News, Stack Exchange|Public APIs with date constraints.|A successful response can be empty.|
|Google, DuckDuckGo|Serper or trial-capped ScrapingBee, otherwise SearXNG. DuckDuckGo uses the local bridge.|ScrapingBee requires dated output and an explicit trial budget. DuckDuckGo recorded intermittent failures. SearXNG recorded empty batches.|
|Search and readers|Tavily, Exa, SerpApi, SearchApi, You.com, Jina, Firecrawl, context.dev and Apify Facebook, LinkedIn and X. Local trafilatura precedes remote readers. Crawl4AI search is disabled, its reader remains available.|Previous transport success does not establish remaining free access.|
|Feeds and imports|RSS/Atom, forum, tutor and community feeds need permitted HTTPS hosts. Manual, owned and CSV inputs use the API. Inbound needs the operator bridge and token.|Synthetic forum RSS and tutor Atom feeds exercise host permissions and replay. An isolated inbound request required both enablement and its token. Retrying produced two evidence events for one lead. The public website bridge remains unverified. YouTube is excluded.|

## Account controls

Metered search and remote readers require matching IDs in CONFIRMED_FREE_SOURCES plus a key. IDs are tavily, exa, serpapi, searchapi, you, jina, firecrawl, crawl4ai, contextdev, apifyfb, apifyli, apifyx, serper, scrapingbee, scrapingant and scrapfly. Use only owner-approved accounts with overage disabled. Google may fall back to SearXNG. SCRAPINGBEE_TRIAL_CALLS defaults to zero. Only an explicit integer from 1 through 66 enables that trial path. Historical Google attempts are charged conservatively. Shared Jina search and reading use a local lifetime ceiling of 280 calls. This does not measure tokens. Shared reader and search allowances are checked under a database lock. Attempt reservations survive job failures. Retries respect cooldowns. All three Apify routes reserve ten cents against the greater of reported usage and the local shared monthly high-water mark, with a ceiling of USD 4.50. These are software limits on a confirmed free allowance. They do not authorize any spending. Reconcile vendor-side sharing, expiry and usage separately.

## Dates and counters

All social IDs in src/adapters.ts including Hacker News and Stack Exchange use 24 hours. Other sources have seven days. Both cutoffs are inclusive. Undated items qualify for intake only from week-filtered search routes or manual, CSV, owned and inbound records. These exceptions expire seven days from intake. No date is invented. Ingestion rechecks age. The leads view checks original evidence at read time, so duplicates cannot extend the window.

From 011, fetched counts normalized candidates after checkpoint handling. Dated counts those with dates and fresh counts those passing the first time filter. Results are accepted evidence before duplicate subtraction. Earlier counters remain unknown. See [measured yield](benchmark-report.md).
