-- Owner-approved rolling limits. Do not change the original publication or
-- receipt time, stored decisions, suppression records or first-seen cohorts.
CREATE OR REPLACE FUNCTION evidence_fresh(src text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN src = 'youtube' THEN false
  WHEN published_at IS NULL THEN CASE
    WHEN src IN ('manual','csv','owned','inbound')
      THEN received_at BETWEEN as_of - interval '336 hours' AND as_of
    -- A result from a week-filtered API could already be seven days old.
    -- Keep that evidence only for the remaining seven days. New Exa/You
    -- searches use a wider filter and require an actual publication date.
    WHEN src IN ('google','search','duckduckgo','serpapi','searchapi','tavily','firecrawl')
      THEN received_at BETWEEN as_of - interval '168 hours' AND as_of
    ELSE false END
  WHEN src IN ('bluesky','mastodon','lemmy','reddit','x','xcommunity','apifyx','apifyli','apifyfb','fbsearch',
               'fbgroups','ighashtags','instagram','facebook','threads','telegram','hackernews','stackexchange')
    THEN published_at BETWEEN as_of - interval '168 hours' AND as_of
  ELSE published_at BETWEEN as_of - interval '336 hours' AND as_of
 END
$$;

CREATE OR REPLACE FUNCTION evidence_fresh(src text, url text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN src = 'youtube' OR url ~* '^https?://([a-z0-9-]+\.)*(youtube\.com|youtu\.be)\.?([/?#]|$)' THEN false
  WHEN url ~* '^https?://([a-z0-9-]+\.)*(facebook\.com|fb\.com|instagram\.com|threads\.(net|com)|x\.com|twitter\.com|bsky\.app|reddit\.com|redd\.it|linkedin\.com|t\.me|telegram\.me|mastodon\.social|lemmy\.world|lemmy\.ml|news\.ycombinator\.com|stackexchange\.com|tiktok\.com)\.?([/?#]|$)'
    THEN published_at IS NOT NULL AND published_at BETWEEN as_of - interval '168 hours' AND as_of
  ELSE evidence_fresh(src,published_at,received_at,as_of)
 END
$$;
