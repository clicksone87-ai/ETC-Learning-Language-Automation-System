-- WordReference blocks automated requests by default. Keep it off pending express permission.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('wordreference','WordReference English Only','feed',false,3),('tenders','EU language tenders (TED)','feed',true,3)
ON CONFLICT DO NOTHING;
-- Only unanswered threads carry an unambiguous original publication date.
INSERT INTO source_configs(source,interval_min) VALUES ('wordreference',30),('tenders',360) ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('wordreference',false),('tenders',true)
ON CONFLICT DO NOTHING;

-- Stack Exchange lists new questions, so one empty feed query replaces the phrase rotation.
-- Old phrases are disabled, not deleted, so their run history stays linked.
UPDATE sources SET kind='feed' WHERE id='stackexchange';
UPDATE discovery_queries SET enabled=false WHERE source='stackexchange' AND phrase<>'';

-- WordReference keeps the seven-day social limit, as do the Apify X and Instagram routes in src/freshness.ts.
CREATE OR REPLACE FUNCTION evidence_fresh(src text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN src = 'youtube' THEN false
  WHEN published_at IS NULL THEN CASE
    WHEN src IN ('manual','csv','owned','inbound')
      THEN received_at BETWEEN as_of - interval '336 hours' AND as_of
    WHEN src IN ('google','search','duckduckgo','serpapi','searchapi','tavily','firecrawl')
      THEN received_at BETWEEN as_of - interval '168 hours' AND as_of
    ELSE false END
  WHEN src IN ('bluesky','mastodon','lemmy','reddit','x','xcommunity','apifyx','apifyxs','apifyig','apifyli','apifyfb',
               'fbsearch','fbgroups','ighashtags','instagram','facebook','threads','telegram','hackernews','stackexchange',
               'wordreference')
    THEN published_at BETWEEN as_of - interval '168 hours' AND as_of
  ELSE published_at BETWEEN as_of - interval '336 hours' AND as_of
 END
$$;
