-- 17 Dec 2026: owner asked to run their GitHub scrapers. They run in the scrapers container and only start once their keys, cookies or account lists are in .env.local.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('duckduckgo','DuckDuckGo','search',true,5),('fbsearch','Facebook search','search',true,5),('fbgroups','Facebook groups','page',true,5),
 ('xcommunity','X communities','page',true,3),('ighashtags','Instagram hashtags','tags',true,4)
ON CONFLICT DO NOTHING;
-- X and Google now search on their own; queries are seeded for every search source at start-up.
UPDATE sources SET kind='search',enabled=true WHERE id IN ('x','google');
-- Logged-in scrapers poll slowly to lower the chance of the account being limited. Google keys have small free quotas.
INSERT INTO source_configs(source,interval_min) VALUES ('duckduckgo',10),('fbsearch',30),('fbgroups',30),('xcommunity',30),('ighashtags',20) ON CONFLICT DO NOTHING;
UPDATE source_configs SET interval_min=30 WHERE source IN ('x','google');
INSERT INTO source_credentials_metadata(source,authorized) SELECT id,true FROM sources ON CONFLICT (source) DO UPDATE SET authorized=true;
-- Instagram hashtag pages (omkarcloud/instagram-scraper, no login). Fresh databases seed languages after migrations.
INSERT INTO languages VALUES('en','English') ON CONFLICT DO NOTHING;
INSERT INTO discovery_queries(source,phrase,lang,interval_min)
 SELECT 'ighashtags',t,'en',120 FROM unnest(ARRAY['learnenglish','englishtutor','englishteacher','ielts','spokenenglish','englishspeaking','englishclass']) t
ON CONFLICT DO NOTHING;
