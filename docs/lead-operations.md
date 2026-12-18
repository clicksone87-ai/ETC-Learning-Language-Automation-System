# Local discovery and contact status · 19 December 2026

The local application is running through migration 019. [Open the dashboard](http://localhost:4317/#overview). The owner lowered the experimental daily target to **250**. This is a target for unique current candidates first seen in a rolling 24 hours. The calendar card uses Pakistan time. Confirmation requires a reviewer. Permission requires evidence for the specific channel. An old draft, a profile, a shared language or a phone code cannot establish a person's current interest.

## Provider health · 19 December at 00:19 PKT

The local SearXNG and scraper health endpoints responded. In the interval from 019 to 00:18, SearXNG recorded one failed attempt in three, Apify X one failed attempt and Bluesky one failure followed by successful requests. The failure summaries did not identify a ban. Apify X and Search had existing pauses through approximately 00:37 and 00:38 PKT respectively. No early requests were made. The DDGS bridge completed four runs and returned 14 items, 12 fresh. Its success cannot verify direct DuckDuckGo access.

The four direct feed connectors still lack URLs. Reddit and Telegram still lack local access settings. See [source choices and wait handling](source-connectors.md). At 00:19 the 13 current candidates had four language labels, ten English, one Japanese, one Russian and one Spanish. No country was verified. There were no permitted contacts or Gmail jobs. [Measurement and collection gaps](benchmark-report.md) explain the daily count.

## Wider searches · 18 December at 14:38 PKT

Eligible social posts can be up to **seven days** old, including posts found via another website, CSV or an import. Other dated web results can be up to **14 days** old. Some providers support shorter filters only. See [exact date handling](source-connectors.md). The daily chart counts first discoveries in 24 hours. No expired record gets a new creation time.

The wider limits moved three existing records back into eligibility. The dashboard now had **13 candidates, zero confirmed, zero permitted** at 14:38 PKT. Ten had English labels and one each had Japanese, Russian and Spanish labels. None had country evidence. The current rules matched ten records on replay. Nine overlapped the stored candidates. The [benchmark](benchmark-report.md) explains the recording gap and why the replay is separate from the dashboard.

Exam searches include IELTS, TOEFL, OET, PTE Academic, TOEIC, CELPIP, Cambridge English and the Duolingo English Test. An applicant asking to study or practise can qualify. A score notice, test booking, hiring ad or teacher selling classes does not establish demand. Search Leads for the exam name or “Exam preparation”. The application does not promise an exam course. Drafts still need a verified service match and permission to use the channel.

## Earlier free-account activation

At 13:55 PKT the owner-confirmed free accounts were enabled in private local settings. The owner authorized use of the included balances only. Schedules, free-only flags, conservative caps, exclusions, contact controls and vendor limits still apply. A monthly or lifetime ceiling can stop calls before the vendor's balance reaches zero. HTTP 402 now stops the discovery job immediately and places that route on a one-day cooldown. An account still requiring payment stays unusable. No subscriptions or billing settings changed.

The free source list covers apifyfb, apifyli, apifyx, tavily, exa, serpapi, searchapi, you, jina, firecrawl, contextdev, serper, scrapingant, scrapfly and crawl4ai. Readers are used only as needed. Some providers have no available independent billing check. The first 16 scheduled completions through 14:11:40 PKT returned 157 items, 53 within freshness and zero new qualifications. The [24-hour replay](benchmark-report.md) had 594 unique observations. At 14:13 the dashboard still showed ten candidates, zero confirmed and zero permitted. There were no Gmail jobs or new cloud generations. No new country evidence appeared.

## What reached review

At 13:33 PKT, the dashboard showed **10 candidates, zero confirmed, zero permitted contacts**. These were seven English, one Japanese, one Russian and one Spanish record by stored labels. All ten lacked country evidence. The 28 historical pending social drafts remain stored. There were no email channels, email drafts or Gmail jobs. Gmail login and opening Drafts read-only succeeded earlier. The recreated worker opened Drafts read-only again at 13:39 PKT and counted zero messages. No live save has been authorized or proven.

In the same 24-hour replay, eight fresh records contained contact-like text. Six contained an email address, three contained a phone number, and one contained both. Three records included web search context. The rules found no clear learner request in five and excluded three as promotional, unrelated or unsafe. Human review could change that judgment. The reporting script counts matches locally without printing addresses or phone numbers.

A [24-hour replay](benchmark-report.md) found six current-rule matches. Five had a service match and three had both a date and a service. The old labels are preserved for review. These figures overlap. Do not add them or promise 250 daily. A nearly 14-hour recording gap coincided with workstation sleep.

## Searches and messages

- Searches have no country restriction. The 22 enabled search sources have 447 terms each across 40 languages, including IELTS and TOEFL in every language. The two hashtag sources each have 38 tags in 13 languages. The schedule prioritizes Spanish, Portuguese, Italian and Arabic every third search when due. Other turns rotate worldwide. Localized phrasing includes Brazilian Portuguese, Spanish, Italian and Arabic dialects. Polling intervals, access, budgets and failure delays still apply. A configured source can be missing credentials.
- Search and offline draft templates cover Arabic, Bengali, Bulgarian, Catalan, Chinese (Mandarin), Croatian, Czech, Danish, Dutch, English, Finnish, French, German, Greek, Hindi, Hungarian, Indonesian, Italian, Japanese, Korean, Latvian, Lithuanian, Norwegian (Bokmål), Persian, Polish, Portuguese, Romanian, Russian, Serbian (Latin), Slovak, Slovenian, Spanish, Swedish, Tamil, Telugu, Thai, Turkish, Ukrainian, Urdu and Vietnamese. Latin-script Hindi and Urdu requests can use a shared Roman reply. Native review is still needed. Mixed scripts, dialects and other languages may be missed. A stated location or phone country code is evidence with limits. A search language never sets the country.
- Search in Leads by post, country, language, source, translation, permitted channel or topic. The local search vocabulary maps six topics across languages. For example, entering “entrevista” or “面接” can find an interview request written in another language. This uses a small vocabulary and stored topic labels. It has no external embedding service or general semantic model.
- Original learner requests may contain email addresses, international phone numbers or WhatsApp links. Search snippets and inferred profiles require separate permission. Extracted page context is excluded from contact evidence. No private contact enrichment, bulk harvesting, sending, automatic approval or account bypass was added.
- [Gmail drafts](http://localhost:4317/#email) show currently permitted email contacts. Review the real request and service match. A permitted contact and active service allow a local draft. Approving the email queues its save to Gmail Drafts. Check the save state. Any actual send remains manual.

## Source and account checks

The dashboard header opens live health and quota details. The overview no longer shows per-source lead counts. A successful scheduled request may have produced nothing. Status below combines local worker history, configuration and separate read-only provider checks. Credentials and response bodies are excluded.

|Source or account|Evidence and remaining issue|
|---|---|
|Facebook search and groups|Previously returned data. Latest checks had no new results, including a Tamil Facebook search at 13:41 PKT. Group results now share the existing response cap across groups. Managed Page comments need an approved page and Graph access.|
|Instagram hashtags and Graph|Hashtag search ran, often with no fresh dated posts. The latest Arabic tag returned no items. Graph comments need an approved professional media ID and token.|
|Bluesky, Mastodon, Lemmy, Hacker News, English Language Learners|Scheduled public calls have succeeded. New Indonesian Bluesky and Lemmy, and German Stack Exchange searches were empty. The German Mastodon run returned 28 dated items, all stale. No direct-contact permission follows from a profile.|
|Google and web search|The Google route selected Serper on confirmation. Its prior success is historical. SearXNG runs independently on the original pinned image with browser emulation disabled and verified TLS. Google and Naver returned 23 weekly results in a connectivity check. The scheduled Chinese retry fetched eight, seven passed freshness. A Japanese search fetched nine, eight passed freshness. Neither yielded a qualification.|
|DuckDuckGo|The separate DDGS bridge returned seven results in a public probe. Yahoo replied, direct DuckDuckGo returned an HTTP 202 challenge. A successful fallback does not verify direct access. Subsequent scheduled searches can be empty. No challenge bypass, proxy or new identity used.|
|Apify Facebook and LinkedIn|Previous successful runs. Free account and included allowance verified. The worker checks plan, balance, allowance and local reservation before each actor run. Next ordinary windows after this check start 19 December at approximately 03:20 PKT for Facebook and 04:42 PKT for LinkedIn. See [Apify subscriptions](https://docs.apify.com/account/subscriptions).|
|Apify X, direct X and X communities|Three HTTP 400 responses preceded the fix. The current [actor schema](https://apify.com/kaitoeasyapi/twitter-x-data-tweet-scraper-pay-per-result-cheapest/input-schema) expects text for Unix seconds and uses in for Indonesian. The corrected X job at 14:09 returned two dated posts, both outside the 24-hour limit then in force. Direct X still needs approved access and the community route needs selected IDs.|
|Reddit|No OAuth credentials configured. [Reddit requires written approval for commercial use](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy). After approval, set REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET and a descriptive REDDIT_USER_AGENT privately.|
|Threads|No THREADS_TOKEN configured. Use a Threads user token with threads_basic and threads_keyword_search for the approved app. See [Meta's keyword-search request](https://www.postman.com/meta/threads/request/34203612-b3b2c12a-7ce6-4d86-a3c6-6d31e3b66ea1).|
|Telegram|No TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is configured. Use a dedicated bot with message access to the permitted chat. [Telegram polling](https://core.telegram.org/bots/api#getupdates) requires the bot to have no active webhook. This route receives updates for that chat only.|
|Website enquiries, communities, forum, RSS and tutor feeds|Website bridge and token are missing. The four feed routes need approved HTTPS feeds and host configuration. No arbitrary feed or private account was substituted.|
|Tavily, Firecrawl, SerpApi, Exa, You.com|All five returned items after activation. Each remains subject to its own schedule and caps.|
|Jina and Context.dev|Searches returned ten and nineteen items respectively, with no usable publication dates. None cleared freshness. Readers remain available when needed.|
|SearchApi, ScrapingBee, Scrapfly, ScrapingAnt, Crawl4AI|SearchApi was enabled with previous successful history. The next scheduled window was still pending. ScrapingBee lacks a trial allocation. Scrapfly, ScrapingAnt and Crawl4AI readers are allowed. Crawl4AI search remains disabled.|
|Gemini, Groq, OpenRouter, Mistral|All four are configured with local limits and rules fallback. Model-list or key checks returned HTTP 200. Mistral previously required payment during generation. No new approved contact required live inference in this interval.|
|GitHub and Hugging Face|Read-only account or quota checks returned HTTP 200. Neither is a live lead feed.|
|Cloudflare and R2|The user-token endpoint gave HTTP 401. [Account-token verification](https://developers.cloudflare.com/api/accounts/tokens/methods/verify/) returned HTTP 200 active. R2 returned HTTP 403 code 10042 requesting enablement. The separate storage endpoint check could not establish bucket access. [Cloudflare requires an R2 subscription](https://developers.cloudflare.com/r2/get-started/). It is optional for offsite backup. No subscription, upload or billing change. Local backup remains available.|
|YouTube|Excluded by the project.|

## Inputs that can improve coverage

The most direct route to permitted email and phone contacts is the owner's enquiry form, an opt-in tutor feed or approved groups where learners request replies. Supply the form integration location, permitted feed URLs or group IDs and the folder or repository names of the other three lead systems. The available local checkout and connected repository list did not identify those three systems. The documented 31/20/25 repository inventories are a separate evaluation. Keep secrets in the protected local configuration. Never share access tokens or app passwords in chat.
