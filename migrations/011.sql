-- Preserve the original decision and evidence. Read-time eligibility ages out
-- even if the scheduler is paused or a duplicate arrives with a new timestamp.
CREATE FUNCTION evidence_fresh(src text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN published_at IS NULL THEN
    src IN ('manual','csv','owned','inbound','google','search','duckduckgo','serpapi','searchapi','tavily','exa','firecrawl','you')
    AND received_at BETWEEN as_of - interval '168 hours' AND as_of
  WHEN src IN ('bluesky','mastodon','lemmy','reddit','x','xcommunity','apifyx','apifyli','apifyfb','fbsearch',
               'fbgroups','ighashtags','instagram','facebook','threads','telegram','hackernews','stackexchange')
    THEN published_at BETWEEN as_of - interval '24 hours' AND as_of
  ELSE published_at BETWEEN as_of - interval '168 hours' AND as_of
 END
$$;
CREATE INDEX raw_events_first ON raw_events(opportunity,id);
CREATE OR REPLACE VIEW leads AS
 SELECT o.id,o.cluster,o.source,o.created,o.lang,o.country,o.geo_evidence,o.service,o.org,
   (o.qualified AND c.intent='Demand' AND f.active) AS qualified,
   o.stage,o.review_status,o.synthetic,o.contacted_at,o.removed_at,o.author,
   s.name source_name,l.name AS language,c.intent,c.confidence,c.need,c.reasons,c.matched,a.score,a.breakdown,
   (f.active AND EXISTS(SELECT 1 FROM channels h WHERE h.opportunity=o.id AND h.allowed)) AS contactable,
   r.body,r.url,r.published,t.body AS translation,k.name AS service_name,f.active AS active_evidence
 FROM opportunities o JOIN classifications c ON o.id=c.opportunity JOIN lead_scores a ON o.id=a.opportunity
 JOIN languages l ON l.id=o.lang JOIN sources s ON s.id=o.source
 JOIN LATERAL (SELECT body,url,published FROM raw_events WHERE opportunity=o.id ORDER BY id LIMIT 1) r ON true
 CROSS JOIN LATERAL (SELECT o.removed_at IS NULL AND o.stage NOT IN ('Suppressed','Archived','Not interested')
   AND evidence_fresh(o.source,r.published,o.created,statement_timestamp()) AS active) f
 LEFT JOIN translations t ON t.opportunity=o.id AND t.lang='en' LEFT JOIN company_knowledge k ON k.id=o.service;

-- Historical runs lack pre-filter counts. NULL distinguishes unknown from zero.
ALTER TABLE staging ADD COLUMN fetched int, ADD COLUMN dated int, ADD COLUMN fresh int;
ALTER TABLE discovery_runs ADD COLUMN fetched int, ADD COLUMN dated int, ADD COLUMN fresh int;
