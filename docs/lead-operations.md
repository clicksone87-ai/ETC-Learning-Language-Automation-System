# Local discovery and contact status · 18 December 2026

Application `cfccf26` is running through migration 018. [Open the dashboard](http://localhost:4317/#overview). The owner lowered the experimental daily target to **250**. This is a target for unique current candidates first seen in a rolling 24 hours. The calendar card uses Pakistan time. Confirmation requires a reviewer. Permission requires evidence for the specific channel. An old draft, a profile, a shared language or a phone code cannot establish a person's current interest.

## What reached review

At 13:33 PKT, the dashboard showed **10 candidates, zero confirmed, zero permitted contacts**. These were seven English, one Japanese, one Russian and one Spanish record by stored labels. All ten lacked country evidence. The 28 historical pending social drafts remain stored. There were no email channels, email drafts or Gmail jobs. Gmail login and opening Drafts read-only succeeded earlier. The recreated worker opened Drafts read-only again at 13:39 PKT and counted zero messages. No live save has been authorized or proven.

In the same 24-hour replay, eight fresh records contained contact-like text. Six contained an email address, three contained a phone number, and one contained both. Three records included web search context. The rules found no clear learner request in five and excluded three as promotional, unrelated or unsafe. Human review could change that judgment. The reporting script counts matches locally without printing addresses or phone numbers.

A [24-hour replay](benchmark-report.md) found six current-rule matches. Five had a service match and three had both a date and a service. The old labels are preserved for review. These figures overlap. Do not add them or promise 250 daily. A nearly 14-hour recording gap coincided with workstation sleep.

## Searches and messages

- Searches have no country restriction. Eight previously configured search routes plus the two Apify routes now have up to 213 unique terms each, including local requests, Roman-script phrases, WhatsApp and Gmail terms. Recent-language rotation serves the least recently attempted eligible language first per route. The configured polling interval, account authorization, cooldown and quota still apply. Two hashtag sources each have 19 tags in 12 languages.
- Search and offline draft templates cover Arabic, Bengali, Chinese (Mandarin), Dutch, English, French, German, Hindi, Indonesian, Italian, Japanese, Korean, Persian, Polish, Portuguese, Russian, Spanish, Tamil, Telugu, Thai, Turkish, Ukrainian, Urdu and Vietnamese. Latin-script Hindi and Urdu requests can use a shared Roman reply. Native review is still needed. Mixed scripts, dialects and other languages may be missed. A stated location or phone country code is evidence with limits. A search language never sets the country.
- Search in Leads by post, country, language, source, translation, permitted channel or topic. The local search vocabulary maps five topics across languages. For example, entering “entrevista” or “面接” can find an interview request written in another language. This uses a small vocabulary and stored topic labels. It has no external embedding service or general semantic model.
- Original learner requests may contain email addresses, international phone numbers or WhatsApp links. Search snippets and inferred profiles require separate permission. Extracted page context is excluded from contact evidence. No private contact enrichment, bulk harvesting, sending, automatic approval or account bypass was added.
- [Gmail drafts](http://localhost:4317/#email) show currently permitted email contacts. Review the real request and service match. A permitted contact and active service allow a local draft. Approving the email queues its save to Gmail Drafts. Check the save state. Any actual send remains manual.

## Source and account checks

The dashboard header opens live health and quota details. The overview no longer shows per-source lead counts. A successful scheduled request may have produced nothing. Status below combines local worker history, configuration and separate read-only provider checks. Credentials and response bodies are excluded.

|Source or account|Evidence and remaining issue|
|---|---|
|Facebook search and groups|Previously returned data. Latest checks had no new results, including a Tamil Facebook search at 13:41 PKT. Group results now share the existing response cap across groups. Managed Page comments need an approved page and Graph access.|
|Instagram hashtags and Graph|Hashtag search ran, often with no fresh dated posts. The latest Arabic tag returned no items. Graph comments need an approved professional media ID and token.|
|Bluesky, Mastodon, Lemmy, Hacker News, English Language Learners|Scheduled public calls have succeeded. New Indonesian Bluesky and Lemmy, and German Stack Exchange searches were empty. The German Mastodon run returned 28 dated items, all stale. No direct-contact permission follows from a profile.|
|Google and web search|Google is using local SearXNG. Some engines returned no results, others timed out. DNS, TCP and TLS succeeded from the container. Restart and a temporary HTTP/1.1 change did not resolve upstream search failures. Original settings restored. The 13:41 PKT Chinese retry reported unavailable engines. The worker retained the retry schedule.|
|DuckDuckGo|Earlier failures triggered cooldown. Removed the backend that ignored weekly filtering. Explicit empty responses now differ from errors. A successful new live result is still unverified.|
|Apify Facebook and LinkedIn|Previous successful runs. Live plan and limits showed a free account, zero base fee, included allowance remaining and a hard stop. Only these two IDs are in the local free-source list. Earliest normal polling times after the check are 19 December at approximately 03:20 PKT for Facebook and 04:42 PKT for LinkedIn. Both remain on their existing schedules. The worker checks these conditions before each actor run. The [provider describes the hard stop](https://docs.apify.com/account/subscriptions). No new actor output was claimed during this check.|
|Apify X, direct X and X communities|Apify X returned HTTP 400 on earlier requests. Exact cause unverified. It stays paused. Direct X needs approved access and the community route needs selected community IDs.|
|Reddit, Threads, Telegram|Approved Reddit session or OAuth credentials, a Threads token, and a dedicated Telegram bot and permitted chat are absent.|
|Website enquiries, communities, forum, RSS and tutor feeds|Website bridge and token are missing. The four feed routes need approved HTTPS feeds and host configuration. No arbitrary feed or private account was substituted.|
|Tavily, Firecrawl, SearchApi, SerpApi|Usage or account endpoints returned HTTP 200. Paid-overage protection was not established. Tavily returned a null pay-as-you-go limit. Searches remain paused.|
|Exa, You.com, Jina, Context.dev|Earlier search history exists. Current free-only access or usable balance unverified. Searches remain paused.|
|Serper, ScrapingBee, Scrapfly, ScrapingAnt, Crawl4AI|ScrapingAnt usage returned HTTP 200, balance unverified. ScrapingBee lacks a configured trial allocation. Remote readers lack confirmed free-only access. Crawl4AI search stays disabled. Local page extraction remains available.|
|Gemini, Groq, OpenRouter, Mistral|Model list or key checks returned HTTP 200 for each. Generation is disabled locally. Mistral previously returned HTTP 402 during generation. Automatic fallback has isolated test coverage. Rules are active.|
|GitHub and Hugging Face|Read-only account or quota checks returned HTTP 200. Neither is a live lead feed.|
|Cloudflare and R2|Token verification returned HTTP 401. This does not establish R2 key validity. Previous bucket access was unverified. No offsite upload. Local protected backup passed.|
|YouTube|Excluded by the project.|

## Inputs that can improve coverage

The most direct route to permitted email and phone contacts is the owner's enquiry form, an opt-in tutor feed or approved groups where learners request replies. Supply the form integration location, permitted feed URLs or group IDs and the folder or repository names of the other three lead systems. The available local checkout and connected repository list did not identify those three systems. The documented 31/20/25 repository inventories are a separate evaluation. Keep secrets in the protected local configuration. Provide only the names of any other providers with verified free-only limits and disabled overage.
