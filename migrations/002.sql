CREATE VIEW channels AS SELECT c.*,p.status,p.evidence,(p.status='Granted' AND s.fingerprint IS NULL) allowed FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id LEFT JOIN suppression_list s ON s.fingerprint=encode(sha256(convert_to(lower(trim(c.contact_ref)),'UTF8')),'hex');
CREATE VIEW leads AS SELECT o.*,s.name source_name,l.name AS language,c.intent,c.confidence,c.need,c.reasons,c.matched,a.score,a.breakdown,
 (o.stage NOT IN ('Suppressed','Archived','Not interested') AND EXISTS(SELECT 1 FROM channels h WHERE h.opportunity=o.id AND h.allowed)) AS contactable,
 r.body,r.url,r.published,t.body AS translation,k.name AS service_name
 FROM opportunities o JOIN classifications c ON o.id=c.opportunity JOIN lead_scores a ON o.id=a.opportunity JOIN languages l ON l.id=o.lang JOIN sources s ON s.id=o.source
 JOIN LATERAL (SELECT body,url,published FROM raw_events WHERE opportunity=o.id ORDER BY id LIMIT 1) r ON true
 LEFT JOIN translations t ON t.opportunity=o.id AND t.lang='en' LEFT JOIN company_knowledge k ON k.id=o.service;
CREATE VIEW valid_services AS SELECT * FROM company_knowledge WHERE active AND verified AND valid_from<=current_date AND (valid_until IS NULL OR valid_until>=current_date);
CREATE VIEW query_metrics AS SELECT q.*,coalesce(sum(r.results),0)::int results,coalesce(sum(r.candidates),0)::int candidates,coalesce(sum(r.qualified),0)::int qualified,coalesce(sum(r.duplicates),0)::int duplicates,round(avg(r.latency)) latency,count(r.id)::int runs,round((coalesce(sum(r.qualified),0)+1.0)/(coalesce(sum(r.results),0)+10),3) yield FROM discovery_queries q LEFT JOIN discovery_runs r ON q.id=r.query_id GROUP BY q.id;
CREATE INDEX ON communication_drafts(opportunity);
CREATE INDEX ON contact_channels(opportunity);
CREATE INDEX ON discovery_runs(query_id);
