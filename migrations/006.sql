-- 16 Dec 2026: sources that work without any login (Mastodon hashtags, Lemmy search) plus Tavily, a free-tier web search key.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('mastodon','Mastodon','tags',true,4),('lemmy','Lemmy','search',true,3),('tavily','Web search (Tavily)','search',true,5)
ON CONFLICT DO NOTHING;
-- Tavily free plan is 1,000 credits a month: one call every 48 minutes is about 900.
INSERT INTO source_configs(source,interval_min) VALUES ('mastodon',10),('lemmy',10),('tavily',48) ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('mastodon',true),('lemmy',true),('tavily',true) ON CONFLICT DO NOTHING;
-- Fresh databases seed languages after migrations, so make sure 'en' exists first.
INSERT INTO languages VALUES('en','English') ON CONFLICT DO NOTHING;
INSERT INTO discovery_queries(source,phrase,lang,interval_min)
 SELECT 'mastodon',t,'en',60 FROM unnest(ARRAY['learnenglish','englishtutor','esl','englishlearning','speakenglish','ielts','englishteacher']) t
ON CONFLICT DO NOTHING;
