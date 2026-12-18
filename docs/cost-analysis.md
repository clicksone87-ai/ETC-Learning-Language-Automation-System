# Current cost boundary · 18 December 2026

After the owner confirmed free accounts, the 018 release enabled the configured searches, readers and writing providers within their existing ceilings. For Apify Facebook, LinkedIn and X, the runtime rechecks the free tier, zero base fee, monthly limits and current usage. The existing local reservation ceiling is unchanged. [Apify documents the hard stop](https://docs.apify.com/account/subscriptions). For other services this relies on the owner's confirmation. The local counters cannot verify other users' spending or paid overage settings. Discovery pauses for a day on the first HTTP 402. No R2 subscription was started. See [current source checks](lead-operations.md).

## Earlier 017 deployment

Metered routes use the explicit [source controls](source-connectors.md) and [provider controls](ai-routing.md). Recorded prior Apify usage consumed account credit. New live inference, paid calls, offsite transfer and paid activation were avoided during takeover. A local attempt count cannot certify a vendor invoice or remaining balance. The 017 deployment also persists pending AI usage, combines shared reader and search budgets and guards the last available Apify reservation. The original 010 pilot ran its own schedule and past billing could not be certified. During the approved upgrade the operator left both confirmation lists empty and selected only local writing rules. The four cloud adapters reported unavailable. No new metered route was authorized. YouTube is excluded. Historical comparisons below preserve the earlier planning assumptions.

# Costs and search review · 15 December 2026

The classification is for the indicated service or runtime. Separate code license and access findings are in the [repository register](repository-evaluation.md). No paid account, hosting, proxy, search, sending or AI service was enabled.

|Component|Class|Operating assumption|
|---|---|---|
|Node, Vue, Inter, PostgreSQL, queue, local classifier, Playwright, XML/CSV parsers|FREE_OPEN_SOURCE_SELF_HOSTED|Hardware, electricity, administration and storage are real operating costs.|
|Docker Desktop|PAID_OPTIONAL|Check organizational eligibility under [Docker terms](https://docs.docker.com/subscription/desktop-license/). A Linux Docker Engine deployment is an alternative.|
|Owner imports and dedicated inbound endpoint|FREE_OPEN_SOURCE_SELF_HOSTED|No fee to use this implementation. Rights to the data remain separate.|
|Approved Meta, Telegram, YouTube, Bluesky and Reddit routes|FREE_TIER_LIMITED|Conditional on authorization, quota, app review and commercial terms. Skip if a paid agreement is required.|
|Gemini, Groq, OpenRouter|FREE_TIER_LIMITED|Free-only approved account, explicit model, owner confirmation and conservative caps required. See [AI routing](ai-routing.md).|
|X official read API|PAID_REQUIRED|[Consumption pricing](https://docs.x.com/x-api/getting-started/pricing). No direct X request path. Approved imports only.|
|Third-party messaging, hosted inference, managed database, cloud proxy|PAID_OPTIONAL|No managed dependency in the stack.|

## Web search

|Option|Class and allowance at review|Credentials, geography and language|Quality and operational risk|
|---|---|---|---|
|[SearXNG](https://docs.searxng.org/dev/search_api.html)|FREE_OPEN_SOURCE_SELF_HOSTED. No project-wide free upstream quota.|Operator's approved HTTPS endpoint with JSON enabled. Language supported. Region depends on engines. Our Google route selects the Google engine only.|Fixture-tested result mapping. No live upstream benchmark. Operators must control frequency and upstream eligibility.|
|[WebSearchFree](https://github.com/drmikecrypto/WebSearchFree)|FREE_OPEN_SOURCE_SELF_HOSTED. No vendor quota promised here.|C++ service, no vendor API key. Region and locale coverage unverified.|Static review only. Multiple upstreams, extraction and caching warrant separate validation before use.|
|[Google Custom Search JSON API](https://developers.google.com/custom-search/v1/overview)|FREE_TIER_LIMITED for eligible existing projects. Closed to new customers. Existing published terms include 100 daily free queries, then $5 per thousand up to the stated daily limit.|API key and search engine ID. Language and country parameters.|No integration. Legacy availability and billing risk.|
|[ScrapingBee](https://www.scrapingbee.com/documentation/google/)|FREE_TRIAL_ONLY. 1,000 introductory credits. [Credit schedule](https://help.scrapingbee.com/en/article/credit-system-explained-1h2ackp/) lists 10 for light and 15 for normal Google searches. At most 100 or 66 of those requests from a fresh trial if nothing else consumes credits.|Managed key. Language and country supported. [Paid plans](https://www.scrapingbee.com/pricing/) beyond trial.|No key or live quality test. The public example is not a search engine.|
|[Brave Search](https://brave.com/search/api/)|PAID_OPTIONAL. $5 per thousand search requests with $5 monthly credits at review. Payment method can be required.|Subscription token. Country and search language controls. Published plan lists 50 queries per second.|No integration or measured relevant yield. A credit grant does not protect against billing.|

Do not infer permanent free service from a GitHub client. None of the search engines has a measured qualified-per-result or stability score on company data. Search pilot design should compare equal original-language queries on approved engines and report duplicates, relevant reviewed results, latency and quota together.
