ALTER TABLE discovery_runs ADD COLUMN synthetic boolean NOT NULL DEFAULT false;
ALTER TABLE discovery_runs ADD COLUMN sample_count integer NOT NULL DEFAULT 0;
UPDATE discovery_runs d SET synthetic=true,sample_count=results WHERE EXISTS(SELECT 1 FROM raw_events r JOIN opportunities o ON r.opportunity=o.id WHERE r.run=d.id AND o.synthetic) AND NOT EXISTS(SELECT 1 FROM raw_events r JOIN opportunities o ON r.opportunity=o.id WHERE r.run=d.id AND NOT o.synthetic);
CREATE OR REPLACE VIEW source_health AS SELECT source,max(created) FILTER(WHERE failure IS NULL) success,max(created) FILTER(WHERE failure IS NOT NULL) failed,sum(results)::int items,sum(qualified)::int qualified,round(sum(duplicates)*100.0/nullif(sum(results),0),1) duplicate_pct,round(avg(latency)) latency,(array_agg(failure ORDER BY created DESC) FILTER(WHERE failure IS NOT NULL))[1] failure FROM discovery_runs WHERE NOT synthetic GROUP BY source;
CREATE TABLE staging(id serial PRIMARY KEY,query_id int REFERENCES discovery_queries,items jsonb NOT NULL,labels jsonb,checkpoint text,started timestamptz NOT NULL,created timestamptz DEFAULT now());
CREATE INDEX ON worker_jobs(source,state);
CREATE INDEX ON staging(created);
CREATE INDEX ON opportunities(synthetic,qualified);
ALTER TABLE worker_jobs ADD COLUMN IF NOT EXISTS completed timestamptz;
