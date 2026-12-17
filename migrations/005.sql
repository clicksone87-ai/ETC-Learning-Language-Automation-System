-- 16 Dec 2026: owner confirmed every source and every contact a person posts publicly in their own request is permitted.
ALTER TABLE opportunities ADD COLUMN contacted_at timestamptz, ADD COLUMN removed_at timestamptz, ADD COLUMN author text;
DROP VIEW leads;
CREATE VIEW leads AS SELECT o.*,s.name source_name,l.name AS language,c.intent,c.confidence,c.need,c.reasons,c.matched,a.score,a.breakdown,
 (o.stage NOT IN ('Suppressed','Archived','Not interested') AND EXISTS(SELECT 1 FROM channels h WHERE h.opportunity=o.id AND h.allowed)) AS contactable,
 r.body,r.url,r.published,t.body AS translation,k.name AS service_name
 FROM opportunities o JOIN classifications c ON o.id=c.opportunity JOIN lead_scores a ON o.id=a.opportunity JOIN languages l ON l.id=o.lang JOIN sources s ON s.id=o.source
 JOIN LATERAL (SELECT body,url,published FROM raw_events WHERE opportunity=o.id ORDER BY id LIMIT 1) r ON true
 LEFT JOIN translations t ON t.opportunity=o.id AND t.lang='en' LEFT JOIN company_knowledge k ON k.id=o.service;
ALTER TABLE communication_drafts ADD COLUMN gmail_state text, ADD COLUMN gmail_error text;
CREATE INDEX ON opportunities(id DESC) WHERE removed_at IS NULL AND contacted_at IS NULL AND NOT synthetic;
CREATE INDEX ON opportunities(contacted_at DESC) WHERE contacted_at IS NOT NULL;
CREATE INDEX ON opportunities(source) WHERE NOT synthetic;
CREATE INDEX ON contact_channels(channel,opportunity);
CREATE INDEX ON communication_drafts(channel_id,id DESC);
UPDATE sources SET enabled=true;
UPDATE source_credentials_metadata SET authorized=true;
UPDATE discovery_queries SET enabled=true;
UPDATE source_configs SET interval_min=10 WHERE source IN (SELECT id FROM sources WHERE kind='search');
ALTER TABLE discovery_queries ALTER COLUMN enabled SET DEFAULT true;
-- Existing databases: new English template version so subjects read "Practice for job interviews in English".
INSERT INTO rule_templates(lang,version,parts) SELECT lang,version+1,jsonb_set(parts,'{subject}','"Practice for"') FROM rule_templates WHERE lang='en' AND version=1 AND parts->>'subject'='English for' ON CONFLICT DO NOTHING;
