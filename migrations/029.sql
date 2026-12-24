-- Close procurement requests at the submission deadline even when the notice is still recent.
ALTER TABLE raw_events ADD COLUMN reply_until timestamptz;

CREATE OR REPLACE VIEW leads AS
 SELECT o.id,o.cluster,o.source,o.created,o.lang,o.country,o.geo_evidence,o.service,o.org,
   (o.qualified AND c.intent='Demand' AND f.active) AS qualified,
   o.stage,o.review_status,o.synthetic,o.contacted_at,o.removed_at,o.author,
   s.name source_name,l.name AS language,c.intent,c.confidence,c.need,c.reasons,c.matched,a.score,a.breakdown,
   (f.active AND EXISTS(SELECT 1 FROM channels h WHERE h.opportunity=o.id AND h.allowed)) AS contactable,
   r.body,r.url,r.published,t.body AS translation,k.name AS service_name,f.active AS active_evidence
 FROM opportunities o JOIN classifications c ON o.id=c.opportunity JOIN lead_scores a ON o.id=a.opportunity
 JOIN languages l ON l.id=o.lang JOIN sources s ON s.id=o.source
 JOIN LATERAL (SELECT body,url,published,reply_until FROM raw_events WHERE opportunity=o.id ORDER BY id LIMIT 1) r ON true
 CROSS JOIN LATERAL (SELECT o.removed_at IS NULL AND o.stage NOT IN ('Suppressed','Archived','Not interested')
   AND (o.source <> 'tenders' OR coalesce(r.reply_until > statement_timestamp(),false))
   AND evidence_fresh(o.source,r.url,r.published,o.created,statement_timestamp()) AS active) f
 LEFT JOIN translations t ON t.opportunity=o.id AND t.lang='en' LEFT JOIN company_knowledge k ON k.id=o.service;
