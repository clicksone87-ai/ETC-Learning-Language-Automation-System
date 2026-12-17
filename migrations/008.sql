-- 17 Dec 2026: owner supplied free-tier keys. Every paid-capable source gets a monthly run cap under its free allowance.
ALTER TABLE source_configs ADD COLUMN IF NOT EXISTS monthly_cap int;
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('exa','Exa','search',true,4),('serpapi','SerpApi','search',true,4),('searchapi','SearchApi','search',true,3),
 ('you','You.com','search',true,4),('jina','Jina search','search',true,4),('firecrawl','Firecrawl search','search',true,3),
 ('crawl4ai','Crawl4AI search','search',true,3),('contextdev','Context.dev search','search',true,3),
 ('hackernews','Hacker News','search',true,3),('stackexchange','English Language Learners','search',true,3),
 ('apifyfb','Facebook posts (Apify)','search',true,5),('apifyli','LinkedIn posts (Apify)','search',true,5),('apifyx','X posts (Apify)','search',true,5)
ON CONFLICT DO NOTHING;
-- interval_min spreads the cap over the month (43200 minutes / cap).
INSERT INTO source_configs(source,interval_min,monthly_cap) VALUES
 ('exa',150,280),('serpapi',180,240),('searchapi',1440,30),('you',150,280),('jina',150,280),('firecrawl',150,280),
 ('crawl4ai',90,480),('contextdev',110,390),('hackernews',30,NULL),('stackexchange',20,NULL),
 ('apifyfb',1260,34),('apifyli',860,50),('apifyx',150,280)
ON CONFLICT DO NOTHING;
-- Existing keyed sources: Tavily 1,000 a month; Serper 2,500 once, spread over about six months.
UPDATE source_configs SET monthly_cap=950 WHERE source='tavily';
UPDATE source_configs SET monthly_cap=400,interval_min=110 WHERE source='google';
INSERT INTO source_credentials_metadata(source,authorized) SELECT id,true FROM sources ON CONFLICT (source) DO UPDATE SET authorized=true;
-- Owner excluded YouTube from the system.
UPDATE sources SET enabled=false WHERE id='youtube';
UPDATE discovery_queries SET enabled=false WHERE source='youtube';
-- Mistral joins the free writing providers.
INSERT INTO ai_providers VALUES('mistral') ON CONFLICT DO NOTHING;
-- Calls to page readers (web extraction) per month, kept under each free allowance.
CREATE TABLE IF NOT EXISTS api_usage(provider text, month date, calls int DEFAULT 0, PRIMARY KEY(provider,month));
