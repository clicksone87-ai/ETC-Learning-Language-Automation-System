# Benchmarks · 19 December 2026

## Latest dashboard snapshot · 19 December at 19:22 PKT

In the last 24 hours, 831 discovery runs included 21 failures. The system fetched 3,069 results. Of 1,485 accepted observations, 336 were duplicates. Among 1,149 unique observations, 1,134 remained fresh. Twelve passed automated checks, seven matched a service and none had permission. The same 16 records had contact hints and no qualifying request. This mixed-version sample is a baseline for the next observation period.

## Evening cohort · 19 December at 18:58 PKT

Replayed `node scripts/yield.ts 2026-12-19T13:58:00Z` before and after updating the matching rules. The 24 hours included 813 runs, 20 failures and 3,026 fetched results. Of 1,447 accepted observations, 332 were duplicates, leaving 1,115 unique items, 1,100 still fresh at cutoff. Twelve met the automated criteria on both versions, seven with a service match. None had an explicit publication date or a permitted contact. All 16 records with contact hints came from searches. Seven lacked a clear request and nine met exclusions. No hint belonged to a qualified candidate. The target remains 250 per rolling day.

Replay evaluates stored records. It cannot recover results excluded upstream or predict new searches. The live open count of 25 at 19:19 PKT spans multiple days and includes six older opaque search links.

A bounded read of [Bluesky Jetstream](https://bsky.network/docs/jetstream/) used the public post collection and commit filter. A 20-second connection check observed 731 posts. A longer sample stopped at the 13.5 MB transfer cap after about 298 seconds with 12,736 non-deleted text records. Neither sample contained a qualifying recent learner request. No post contents, URLs or contact details were saved. The sample does not estimate a daily rate. The normal targeted Bluesky connector remains active.

## Afternoon cohort · 19 December at 15:55 PKT

`node scripts/yield.ts 2026-12-19T10:55:00Z` covered 686 attempts including 18 failures. Of 2,502 fetched records, 1,166 were accepted and 257 were duplicates. There were 909 unique observations, 897 fresh at the cutoff. Of these, 660 had no clear request, 231 met exclusion rules, and six expressed demand. Five passed the current threshold, three for exams and two for workplace needs. Three had a service match. None of the five had an explicit publication timestamp. Their age evidence relied on existing week-filtered web searches. No one was reviewer-confirmed or eligible for contact. Eleven observations contained email or phone hints, with no qualifying request among them.

On a read-only replay of the same records the earlier and current code both found six demand signals and the same five candidates. The improvement on targeted question fixtures does not prove better real-world recall. The earlier comparison sample remained at 29 of 60 positives detected and zero of 60 negative examples incorrectly accepted. See the [volume calculation and direct request alternative](learner-enquiries.md).

The first production Tavily request on the new build at 16:04:56 returned 20 hits. Thirteen passed freshness, four were duplicates and nine were new, with zero qualified. It falls outside the comparison window.

## Overnight sample · 19 December at 04:17 PKT

The read-only 24-hour report from `node scripts/yield.ts 2026-12-18T23:17:00Z` included 373 runs, 11 failures and 362 completed runs from 26 routes. ETC accepted 649 observations. After 95 duplicates, 554 were unique and 535 remained fresh. Five stored candidates still qualified in the dashboard cohort, 2% of the daily goal of 250. Reapplying the current rules to this sample retained four with service matches. The difference is one historical Tavily result without an explicit publication date. It triggers the current exclusion for promotion, unrelated need or unsafe content, with no service match. Two of the five stored candidates and two of the four replay matches had explicit dates. The earlier decisions remain unchanged. Four observations contained contact hints, one email and three phone numbers. None was a qualifying request.

The live dashboard reported zero confirmations and zero permitted contacts. Historical confirmation data did not cover the whole reporting interval. Across the longer publication windows, 14 current candidates had ten English, two Japanese, one Russian and one Spanish post. Country was unknown for every candidate. Queries ran in 38 of 40 configured languages. The sample includes an earlier workstation interruption and multiple builds. It cannot establish a stable daily rate.

The corrected singleton schedules ran without failure. The four feed jobs at 04:15 PKT contributed six fresh records, one duplicate and five new observations. None qualified. Facebook Groups returned no new items. Two SearXNG jobs succeeded without usable results. No provider ranking, research link or board listing was counted as a learner.

## Four feed activation · 19 December at 01:17 PKT

The [current schedule](source-connectors.md) has 10,032 enabled keyword queries across 40 languages. A keyword count measures available terms, not executed searches or people reached. The first four live RSS jobs on 020 produced 68 dated status records. Of those, 58 passed the seven-day rule, 17 were duplicates and 41 were new. None qualified. The earlier 16-feed research sample overlapped some of these routes and is excluded from acquisition.

In the 24 hours ending 01:17 PKT, `node scripts/yield.ts 2026-12-18T20:17:00Z` recorded 247 runs, nine failures, 449 accepted observations, 49 duplicates, 400 unique observations and 383 still fresh. Four current candidates were first seen in that window. Three matched the newer rules on replay. Stored decisions were preserved. Two records had contact hints, one email and one phone. Neither had a qualifying request. The dashboard showed zero confirmations and zero permitted contacts for the window. The 13 current records span multiple days. A 24-hour discovery cohort does not shorten the seven-day limit for social publications or the 14-day maximum for other web content.

At 01:27 PKT a separate read-only check covered 741 stored records still within the applicable age limit, excluding removed, suppressed and uninterested records. Nine matched the final classifier. All nine were already in the current queue. Twelve had contact hints and none of the twelve matched a direct request. The difference from 13 stored candidates warrants human review. No earlier decision or publication date was rewritten.

The sample includes interrupted collection and several versions. The target of 250 qualified candidates a day has not been reached. Reference links, undated social posts and synthetic tests are excluded.

## Interrupted collection · 19 December at 00:18 PKT

The read-only run of `node scripts/yield.ts 2026-12-18T19:18:00Z` covers the preceding 24 hours. There were 208 recorded runs including seven failures. The 350 accepted observations included 26 duplicates, leaving 324 unique records. Of these, 307 were within current freshness limits and four were still qualified under stored decisions. The latest rules replayed three positives. Two unique records had contact hints and neither qualified. At 00:19 the live dashboard showed four of 250 in the daily cohort, zero reviewer confirmations, zero permitted contacts and 13 current candidates overall. Older runs lack fetched or fresh telemetry, so no whole-day totals for those fields are inferred.

This window includes several builds and long collection gaps. The first run was at 10:42:46 PKT on 18 December. Runs stopped after 14:56:52 and resumed at 00:06:44 on 19 December. Windows logged Modern Standby entry at 15:02:31 and exit at 00:06:15. No host power policy was changed. One full uninterrupted day is still needed.

The narrower period from migration 019 to the 00:18 cutoff recorded 39 runs, three failures, 260 fetched items, 92 within freshness and zero new qualifications. These results precede the provider wait update. There is no evidence yet of a throughput improvement from that update.

## Wider windows · 18 December at 14:38 PKT

At cutover, all 1,318 opportunities, 1,518 raw events, 28 channels and 28 drafts remained in place. Replacing the expiry functions on migration 019 increased current eligible records from ten to 13. The three additional records came from the existing database. No new acquisition was credited for restoring their eligibility.

`node scripts/yield.ts 2026-12-18T09:38:44Z` recorded 412 runs with 33 failures over the previous 24 hours. There were 630 accepted observations, 40 duplicates and 590 unique records, 457 within the new age limits. Thirteen were still eligible by stored decisions. Ten matched the revised rules, nine of which overlapped the stored 13. Eight replay matches had dates, six had a service match and four had both. Ten records contained contact hints, none of which qualified. The dashboard showed zero confirmations and no permitted contact channels. This mixed-release interval had a gap of nearly 14 hours. The 250-per-day target remains unverified.

After the new rule changes the original synthetic set found 32/32 requests. The second regression set found 48/60. The two previously inspected comparison sets found 19/30 and 10/30. No negative was scored positive in those four replays. The targeted language and exam checks are additional regression tests, not an estimate of live accuracy. Native review is still needed.

## Free-account update · 18 December at 14:11 PKT

At 14:11:40 PKT, `node scripts/yield.ts 2026-12-18T09:11:40Z` measured 405 attempts, 34 failures, 639 accepted events and 45 duplicates over 24 hours. Of 594 unique observations, 351 passed current freshness checks. Ten retained a current stored qualification. Six matched current rules on replay, five had a matching service, and three had both a service match and a publication date. Seven fresh records had contact hints. None matched a qualifying learner request. The live dashboard had zero confirmed and zero permitted.

The last 16 completed searches from 13:55 through 14:11:40 PKT had no recorded failure. They returned 157 items, 53 passing freshness, with zero new qualifications. A separate SearXNG connectivity check is excluded. The full window spans several releases and a 50,084.791 second gap. The 250 target remains unproven.

## Earlier target and evidence · 18 December at 13:33 PKT

The owner revised the goal to **250** per rolling 24 hours. Application `cfccf26` on 018 ran `node scripts/yield.ts 2026-12-18T08:33:00Z`. This window includes legacy runs. Of 398 source attempts, 34 failed. The remaining runs accepted 617 records including 49 duplicates, giving 568 unique observations. The longest gap was 50,084.791 seconds. Of 310 still within age limits, ten retained an eligible stored label. All ten lacked a permitted channel. The live dashboard showed zero reviewer confirmations. Full-day confirmation history predating 014 is unavailable.

The read-only replay now considers the original URL when a search engine returns a social post. Of six current-rule matches, four were dated, five matched services and three met both tests. All six received English labels on replay. Stored labels were English (7), Japanese (1), Russian (1) and Spanish (1). All ten countries were unknown. Stored decisions and replays overlap. Five early post-update runs returned 28 dated records, none fresh. This window cannot establish the new version’s daily yield.

The aggregate contact check in `scripts/yield.ts` found eight fresh records with an email or international number, including three with search context. Six contained email addresses and three contained telephone numbers. One contained both. Five lacked clear demand under the current classifier and three triggered exclusion rules. None passed current qualification. No contact data is printed.

Frozen synthetic samples with 60 positives and 60 negatives previously produced 20 true positives and two false positives. After error analysis and changes the same samples produced 29 true positives and no false positives, missing 31 requests. This is a regression comparison. Assess generalization on fresh labels.

## Measurement boundary

The local database moved to 017 on 18 December at 12:10 PKT. Each section identifies the window and version measured. Current channel counts reflect the new permission rules, so a fresh replay can differ from the stored historical figures. The new counters and positive demand decisions need a complete post-upgrade day for a comparable report. An open dashboard candidate is not a human-confirmed lead.

### First scheduled activity on 017

From 12:10 to 12:17 PKT, the worker completed one run each for local search, Facebook search, Lemmy, Stack Exchange, Bluesky and Mastodon. All six succeeded. The counters recorded one fetched observation after checkpoint filtering, one dated, one fresh, one accepted, no duplicates and zero new qualifications. This was a single Mastodon observation, classified and scored on the original volume. The earlier 15 eligible candidates were existing records. By 12:23 PKT nine runs had completed across seven routes. The new observation and qualification counts were unchanged. This short period does not establish a daily rate.

### Overlapping day ending 18 December at 12:13 PKT

The local `node scripts/yield.ts 2026-12-18T07:13:00Z` report at 12:14 PKT spans both versions. It counted 399 runs, 37 failures, 836 accepted events, 111 duplicates, 725 unique observations and 388 age-eligible records. Of 15 stored eligible candidates, 10 passed a read-only replay with the revised rules. Six matched services and three had both a service and a date. Zero of the 15 had usable contact permission. The dashboard's zero new confirmations and the report's unavailable historical total answer different questions. Only the last few minutes had the new confirmation field and collection counters. The window still includes the 13 h 54 min 45 s gap.

The 10 replay matches all carried English labels. Earlier stored decisions have been preserved. Do not add results across overlapping days or present these observations as confirmed production leads.

## What the 010 pilot produced

In the 24 hours ending **18 December at 10:50 PKT**, the pilot recorded **1,014 unique observations**. Of 297 that met the age rules, **eight** passed the candidate classifier in a read-only replay. Four of the eight matched a current company service. Only two of those four had a publication date. The earlier pilot lacked a separate positive demand decision, so the number of genuine, reviewer-confirmed leads is **unknown**. These results do not support 500 qualified requests per day.

The interval starts on 17 December at 05:50 UTC inclusive and ends on 18 December at 05:50 UTC exclusive. The longest gap between source runs was **13 h 54 min 45 s**. The last run before the gap was at 20:48:01 PKT and the next was at 10:42:46 the following morning. Windows sleep and wake events fell inside the gap. The worker resumed without a container restart. This is a calendar window with interrupted coverage. No rate has been extrapolated from its active hours.

|Measure|Count|Meaning|
|---|---:|---|
|Recorded source runs|375|337 successes and 38 failures across 23 routes. A successful response can be empty.|
|Fetched, dated, fresh before ingestion|Unknown|Schema 010 lacked these counters.|
|Accepted evidence|1,197|Includes repeat observations.|
|Duplicate events|183|15.29% of accepted events.|
|Unique observations|1,014|736 have a publication timestamp.|
|Age-eligible unique observations|297|First evidence assessed at the cutoff. The limited [undated exceptions](source-connectors.md) still apply.|
|Initial qualified decisions|22|Sum recorded by the pilot at ingestion.|
|Records still carrying a qualified flag|15|A flag alone does not put a record on the current Leads list.|
|Stored qualifications eligible for review|11|Open, age-eligible, qualified and classified as Demand. Four dated. Three had a channel allowed by the historical policy.|
|Candidate replay across all 297|8|Four dated, four with a valid service and two with both. Replay covers age eligibility independent of current review stage.|
|Replay among the 11 stored eligible records|7|Two Apify Facebook, one Facebook search, one Firecrawl, one Google and two Tavily.|
|Retained replay with service and non-inferred permission|0|The report excludes the legacy inferred evidence string. Any future draft also requires a full current permission and suppression check.|
|Reviewer-confirmed requests|Unknown|The report returns null unless migration 014 covered the full window. A service assignment or draft approval cannot substitute for this decision.|

### Where the matches came from

The fixed rules labeled 236 age-eligible records as English, 50 as undetermined and 11 as other languages. All eight replay matches carried an English label. The predicted needs were four requests for lessons, three for workplace communication and one for interview preparation. The two dated service matches covered workplace communication and an interview. A rule-derived language label may differ from the writer’s actual language. Worldwide targeting has yet to produce a verified multilingual sample in this window.

|Route|All replay matches|With a service|Dated with a service|
|---|---:|---:|---:|
|Apify Facebook|2|1|1|
|Facebook search|2|1|1|
|Tavily|2|1|0|
|Firecrawl|1|1|0|
|Google|1|0|0|

### Source health during this interval

Facebook search recorded 2 failures in 10 runs and groups 1 in 3. Instagram recorded 3 in 27. Apify X failed 3 of 4 times and DuckDuckGo 4 of 6. The search fallback produced no accepted evidence across 61 runs, including three failures. Lemmy alone accounted for 100 of the 183 duplicate observations. The three social routes Bluesky, Mastodon and Lemmy recorded 675 accepted events combined and no retained replay matches. These counts reflect the original pilot, including older adapters. The separate Instagram detail check recovered three dates out of 24 candidates, all outside the social window.

### Reproduction and comparison

From the project root, use Node 24 with local Docker running. The first command reads pilot data in a read-only transaction and prints aggregates. The second runs only labeled synthetic examples. Neither changes dashboard decisions or contacts a provider.

```powershell
node scripts/yield.ts 2026-12-18T05:50:00Z
node scripts/intent-report.ts
```

The reporter at `544ab40` evaluates age at the stated cutoff. All four windows were reproduced with the final classifier at `d296911`. Weights, services, current stage, permissions, retention and deletions reflect the state at read time. The earlier reporter counted two flagged records that lacked the Demand classification. This correction changes the 17 December 18:30 count from ten to eight and the 18 December 10:50 count from 13 to 11. The following windows overlap and cannot be added.

|End of 24 hours, PKT|Runs|Failures|Unique|Age-eligible|Stored eligible|Replay across all age-eligible|With a service|Dated with a service|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|17 Dec 18:30|272|12|915|248|8|5|3|2|
|17 Dec 19:15|301|13|937|269|9|6|3|2|
|17 Dec 20:00|329|14|950|280|13|10|4|2|
|18 Dec 10:50|375|38|1,014|297|11|8|4|2|

## Multilingual demand recognition

**The current rules miss many ways of asking for help.** Two independent specialist sessions each wrote 60 SYNTHETIC posts with labels before seeing predictions, previous sets or code. Each used three learner requests and three other posts in each of English, Spanish, Portuguese, French, German, Arabic, Urdu, Hindi, Chinese and Japanese. The examples were kept separate from tuning. The second sample was first scored after the application was frozen at `d296911`.

On this last sample, the classifier found **6 of 30 requests** and correctly rejected **30 of 30 other posts**. This gives 20% recall. Only six posts were flagged, so the absence of false positives provides weak evidence about precision. Across both evaluation sets at the final revision, the rules found 20 of 60 requests and misclassified two of 60 other posts. Combined precision was **90.9%** (20/22), recall **33.3%** (20/60). These are demand decisions before age, score, service or permission checks. The samples are small, balanced and machine-authored. They cannot estimate production precision, recall or conversion.

|SYNTHETIC set|Languages|Rules at scoring|True positives|Misses|False positives|True negatives|
|---|---:|---|---:|---:|---:|---:|
|Initial 64, first score|16|7e25a23|10|22|3|29|
|Initial 64, after tuning|16|d296911|32|0|0|32|
|Audit 120, first score|20|e011660|17|43|13|47|
|Audit 120, after tuning|20|d296911|48|12|0|60|
|Blind 60, first score|10|a9ef2df|12|18|3|27|
|Blind 60, final replay|10|d296911|14|16|2|28|
|Independent 60, first score|10|d296911|6|24|0|30|

The original blind score at `a9ef2df` was 80% precision and 40% recall. The later application correction came from separate synthetic checks on course inquiries and non-learning requests. The first two sets in the table informed earlier rule revisions. In the newest sample the rules missed every positive in English, German, Urdu, Chinese and Japanese. Small groups of three positives per language cannot establish a ranking. Obtain independent human judgments on permitted accepted and rejected records before estimating genuine yield. Reviewers should mark demand separately from service fit and contact permission.

## Historical source health · 24 hours ending 17 December at 18:30 PKT

|Routes|Recorded observations in this window|
|---|---|
|Bluesky, Mastodon, Lemmy|46 runs each. 183, 222 and 266 accepted events respectively. One failure each for Bluesky and Mastodon.|
|Facebook search and groups|Four search runs and two group runs. One failure each, with 4 and 26 accepted events.|
|Instagram hashtags|19 runs with one failure and 84 undated historical events. Separate post-fix read returned 24 candidates, three dated and zero fresh. No persistence.|
|DuckDuckGo, SearXNG|Four failures in six DuckDuckGo runs. One failure in 45 SearXNG runs and zero accepted results.|
|Apify Facebook, LinkedIn, X|One successful Facebook and LinkedIn run each. One X success and two HTTP 400 failures.|
|SearchApi, Stack Exchange|One and ten runs respectively, all with zero accepted evidence.|
|Other recorded routes|Google, Tavily, Exa, Firecrawl, You.com, SerpApi, Jina, context.dev, Crawl4AI and Hacker News recorded successful results. Crawl4AI search is now disabled.|

## Engineering measurements · 18 December

In the final local SYNTHETIC run, ingesting 50 items in one transaction took 401 ms. The list request took 32 ms. Node reported 164,777,984 bytes resident. Three simulated HTTP 429 responses led to queued fallback in 50 ms. These are single local measurements that exclude live acquisition and human review.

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
