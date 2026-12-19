-- Owner decision 19 Dec 2026: leads are only people asking to learn English.
-- Remove the company prospects lane and everything it created (no draft was sent).
DELETE FROM duplicate_clusters WHERE id IN (SELECT cluster FROM opportunities WHERE source='companies');
DROP TABLE IF EXISTS company_prospects, company_areas;
DELETE FROM worker_jobs WHERE source='companies' OR queue='companies';
DELETE FROM raw_events WHERE source='companies';
DELETE FROM discovery_runs WHERE source='companies';
DELETE FROM discovery_queries WHERE source='companies';
DELETE FROM source_configs WHERE source='companies';
DELETE FROM source_credentials_metadata WHERE source='companies';
DELETE FROM sources WHERE id='companies';

-- Use the free search allowances the owner pays nothing for. Searches were running
-- at about one twentieth of them. The monthly caps and lifetime limits still stop each service.
UPDATE source_configs SET interval_min=15, monthly_cap=1500 WHERE source='google';  -- Serper, 2,500 lifetime credits
UPDATE source_configs SET interval_min=60 WHERE source IN ('serpapi','exa','you');
