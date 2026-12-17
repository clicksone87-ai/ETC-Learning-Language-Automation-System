# Benchmarks · 17 December 2026

## Actual 24-hour cohort

The window is 16 December 13:30 UTC inclusive through 17 December 13:30 UTC exclusive, or 18:30 to 18:30 Pakistan time. The existing pilot used changing rules during the interval. Read-only local replay at d4bd1db used the configured weights and a fixed cutoff. No raw records were exported or modified.

|Measure|Value|Interpretation|
|---|---:|---|
|Source runs|272|260 successes and 12 recorded failures across 23 sources with activity|
|Fetched, dated and fresh before ingestion|Unknown|The live 010 database did not record these counters. No extrapolation from accepted rows.|
|Accepted evidence|1,087|Includes repeat observations.|
|Duplicate events|172|15.82% of accepted evidence.|
|Unique records|915|699 have a publication timestamp.|
|Age-eligible unique records at cutoff|248|Rechecks first evidence, including allowed undated records.|
|Initially classified as qualified|17|1.86% of unique records. Earlier classifier decisions are not human confirmations.|
|Retained stored qualifications|10|1.09% of unique records. Three have dates, seven rely on a search window.|
|Historically marked contactable among ten|2|Both relied on the previous policy.|
|Revised classifier on all 248|5|Four of the ten retained qualifications plus one other candidate.|
|Revised retained with explicit permission and service|0|Legacy inferred permission needs new evidence.|
|Reviewer-confirmed qualifications|0|No human validation set. Precision, recall and conversion remain unknown.|

The ten came from Apify Facebook (2), DuckDuckGo (1), Firecrawl (2), Google (1), Tavily (3) and You.com (1). After the revised filter, two Apify Facebook, one Firecrawl and one Google record remained from this group. A review of restricted word categories suggested listings, recruitment, tutor marketing and example sentences in search results. The revised classifier was informed by these observations. They are not an independent evaluation set. Replays do not change the dashboard.

No stable rate or 500-per-day result follows from this window. Run the report with Node 24 from the project root. It uses local read-only SQL and prints aggregate counts. Date checks use the supplied cutoff. Review, permission, configuration and deletion state reflect the time of reading. Historical results can change after retention or review.

```powershell
node scripts/yield.ts 2026-12-17T13:30:00Z
```

## Source health

|Routes|Recorded observations in this window|
|---|---|
|Bluesky, Mastodon, Lemmy|46 runs each. 183, 222 and 266 accepted events respectively. One failure each for Bluesky and Mastodon.|
|Facebook search and groups|Four search runs and two group runs. One failure each, with 4 and 26 accepted events.|
|Instagram hashtags|19 runs with one failure and 84 undated historical events. Separate post-fix read returned 24 candidates, three dated and zero fresh. No persistence.|
|DuckDuckGo, SearXNG|Four failures in six DuckDuckGo runs. One failure in 45 SearXNG runs and zero accepted results.|
|Apify Facebook, LinkedIn, X|One successful Facebook and LinkedIn run each. One X success and two HTTP 400 failures.|
|SearchApi, Stack Exchange|One and ten runs respectively, all with zero accepted evidence.|
|Other recorded routes|Google, Tavily, Exa, Firecrawl, You.com, SerpApi, Jina, context.dev, Crawl4AI and Hacker News recorded successful results. Crawl4AI search is now disabled.|

## Engineering measurements

The final SYNTHETIC 50-item ingestion sample took 713 ms in a transaction. Node reported 164,626,432 bytes resident. Three simulated 429 responses triggered queued fallback in 68 ms. These samples exclude network acquisition and human review.

## Historical report · 15 December

The following figures describe the earlier empty system only.

## Experimental business target

The target is 500 unique qualified requests in a day. It is not a forecast. Production discovery is off. The local database had no discovery runs or opportunity records at the authenticated verification. The numbers below describe that empty operating state.

|Measure|Result|
|---|---|
|Raw, unique, qualified and contactable today|0, 0, 0, 0|
|Duplicate rate, qualification rate and conversion rate|Undefined with no observations|
|Source contribution, reliability, language mix and evidenced countries|No live demand sample|
|Search and AI quotas|No provider balance measured. No approved live account was required or used.|
|Live acquisition costs|No paid service invoked. Hardware, power and labor costs were not estimated.|

No daily yield can be extrapolated from local throughput. The present constraint is authorized input and relevant supply. Coverage also depends on source approval, platform quotas, polling intervals, result windows, language quality, duplicates and human validation. Report a multi-day UTC cohort with reviewed false positives and missed opportunities before judging the target.

## Engineering samples

- Final Compose integration test processed **50 synthetic requests in 578 ms** using one ingestion transaction. The Node test process reported 127,127,552 bytes resident immediately after that batch. A host run of the same size took 1,416 ms. These short samples include PostgreSQL writes. They exclude external collection, human review and real-world variation.
- The final queued three-provider exhaustion case completed in **55 ms** with mocked responses. Actual cloud latency is unmeasured.
- A live [public release feed](https://github.com/microsoft/playwright/releases.atom) gave ten software releases in 2,374 ms on the host. This was a transport and parsing check. No prospect records were created.
- A single Docker stats observation around backup QA showed 43.93 MiB web, 39.20 MiB worker and 51.92 MiB PostgreSQL. The corresponding CPU samples were 0.00%, 0.01% and 0.08%. These are brief observations, not a sustained load test or upper bounds.
- Host hardware, frontend probe and selection rationale are in [architecture](architecture.md). Vite bundle sizes are in [testing](testing-report.md).

## Further measurement

Use identical owner-approved query sets across approved sources and languages. Report eligible results per request, per hour and per cost, together with each provider's failure and cooldown counts. Track classification precision, recall and F1 on an independently reviewed multilingual sample. Compare semantic duplicate methods only on labeled pairs, especially cross-language lookalikes. Avoid budgets based solely on raw hits or requests per second.
