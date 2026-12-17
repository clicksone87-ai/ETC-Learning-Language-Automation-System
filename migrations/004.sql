UPDATE sources SET kind='search' WHERE id='google';
UPDATE sources SET kind='page' WHERE id='instagram';
CREATE UNIQUE INDEX IF NOT EXISTS one_active_poll ON worker_jobs(source) WHERE state='running' and source is not null;
CREATE INDEX ON raw_events(created);
CREATE INDEX ON contact_permissions(status);
CREATE TABLE semantic_matches(
 opportunity int REFERENCES opportunities ON DELETE CASCADE,
 candidate int REFERENCES opportunities ON DELETE CASCADE,
 reason text NOT NULL,
 PRIMARY KEY(opportunity,candidate)
);
