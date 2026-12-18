-- A social post retains its 24-hour limit even when a web search finds it.
-- Preserve the original record and apply the same policy on every read.
CREATE FUNCTION evidence_fresh(src text, url text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN src IN ('google','search','duckduckgo','serpapi','searchapi','you','jina','firecrawl','crawl4ai','contextdev','tavily','exa') THEN
   CASE
    WHEN url ~* '^https?://([a-z0-9-]+\.)*(youtube\.com|youtu\.be)\.?([/?#]|$)' THEN false
    WHEN url ~* '^https?://([a-z0-9-]+\.)*(facebook\.com|fb\.com|instagram\.com|threads\.(net|com)|x\.com|twitter\.com|bsky\.app|reddit\.com|redd\.it|linkedin\.com|t\.me|telegram\.me|mastodon\.social|lemmy\.world|lemmy\.ml|news\.ycombinator\.com|stackexchange\.com|tiktok\.com)\.?([/?#]|$)'
      THEN published_at IS NOT NULL AND published_at BETWEEN as_of - interval '24 hours' AND as_of
    ELSE evidence_fresh(src,published_at,received_at,as_of)
   END
  ELSE evidence_fresh(src,published_at,received_at,as_of)
 END
$$;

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
   AND evidence_fresh(o.source,r.url,r.published,o.created,statement_timestamp()) AS active) f
 LEFT JOIN translations t ON t.opportunity=o.id AND t.lang='en' LEFT JOIN company_knowledge k ON k.id=o.service;
