# Source connectors

All network collection starts disabled. Set DISCOVERY_ENABLED=true in .env.local only after authorization, restart the stack, confirm permission and enable the individual source in Sources. Activate a corresponding query or feed in Search queries. Use a dedicated free-only account and no billing. The scheduler gates on both source and query intervals. Discovery settings do not affect explicit local imports.

|Channel|Implementation and access|Evidence boundary|
|---|---|---|
|Facebook, priority 10|[Page posts](https://developers.facebook.com/docs/pages-api/posts/) via FACEBOOK_PAGE_TOKEN, numeric FACEBOOK_PAGE_ID and operator-verified META_GRAPH_VERSION such as vNN.N|Comments on recent managed Page posts only. App approval and appropriate read permissions required. No private groups, profile harvesting or general Facebook search.|
|Web search|[SearXNG JSON](https://docs.searxng.org/dev/search_api.html) via SEARX_URL with approved public HTTPS endpoint, search path included|Configure permitted upstream engines yourself. Local addresses are rejected by the fetch policy. The Google route requests the google engine only. The endpoint must have permission to query that engine.|
|Bluesky|[AT Protocol search](https://docs.bsky.app/docs/api/app-bsky-feed-search-posts) public endpoint with language and latest order|Public endpoint availability can change. Authentication demands degrade the connector.|
|Reddit|Approved OAuth application, REDDIT_TOKEN and identifying REDDIT_USER_AGENT for [Reddit search](https://www.reddit.com/dev/api/#GET_search)|Commercial access must be cleared under [data terms](https://redditinc.com/policies/data-api-terms). No session cookie imports.|
|Instagram|[Instagram login](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/changelog/) using INSTAGRAM_TOKEN, INSTAGRAM_MEDIA_ID and META_GRAPH_VERSION|Recent comment text on one authorized professional media object. No profile expansion.|
|Threads|THREADS_TOKEN for [keyword search](https://developers.facebook.com/docs/threads/keyword-search/)|Scope and app review determine coverage.|
|YouTube|YOUTUBE_API_KEY for [video search](https://developers.google.com/youtube/v3/docs/search/list)|Titles and descriptions only. No automated comment expansion. Check console quota.|
|Telegram|Dedicated bot with TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID via [getUpdates](https://core.telegram.org/bots/api#getupdates)|Only messages from that approved chat are retained. A polling bot must not share another service's webhook or update stream.|
|RSS, public forums, community sites, tutor requests|RSS_URL, FORUM_URL, COMMUNITY_URL or TUTOR_URL plus ALLOWED_FEED_HOSTS containing comma-separated exact hostnames|Authorized RSS or Atom only. DTDs, redirects, private IPs and oversized responses rejected.|
|Inbound|Enable inbound and set INBOUND_TOKEN with at least 24 random characters. A trusted local form backend posts JSON to /api/inbound with Bearer token and X-ETC header set to 1.|No secret in client-side forms. An enquiry does not automatically grant outreach permission.|
|X and owned conversations|Enable authorized import and choose the source when uploading CSV or entering evidence|No paid X access, unattended private-account access or direct Google account access.|
|Manual URL, CSV|Authenticated input, up to 200 rows and 600 KB. A URL needs the source text.|No arbitrary URL fetch. Supply country only with matching explicit evidence.|

Normalized fields are text, url, externalId, published, country, geoEvidence, translation and synthetic. Only text is required. Use ISO dates. Import real and synthetic batches separately. Synthetic example follows.

```csv
text,url,externalId,published,country,geoEvidence,translation,synthetic
"Necesito clases de inglés para una entrevista",https://example.org/demo,DEMO-1,,,,"I need English lessons for an interview",true
```

## Runtime contract

src/adapters.ts exposes initialize, validateConfiguration, healthCheck, discover, fetch, normalize, checkpoint, getMetrics and shutdown. Calls return at most 50 items. Each request is bounded, and unsuccessful polls stay visible. Search results are one-page samples. Head-item checkpoints and Telegram offsets advance after dedup commits. Fast moving feeds can skip items beyond the first page. A changed page can cause repeats. Evidence clustering is the second line of defense.

The worker claims jobs with row locks, leases, priority, unique keys and bounded retries. Discovery, normalization, classification and dedup use transactional staging. Operator imports are synchronous. Writing has inline and queued modes. Maintenance handles sessions, closed-record retention and expired staging. Training is opt-in. Jobs with expired leases can resume. Failures back off, and repeated failures or authorization errors can suspend a source. Review the cause before Retry. One worker serializes network calls. Additional workers and high-volume concurrency have not been load tested.

Query ranking uses (qualified + 1) / (items + 10) plus a bounded waiting-time bonus within each source. Language and market are query metadata. Only supported API language parameters are used. No nationality or sensitive traits are derived. Market does not force provider geolocation.
