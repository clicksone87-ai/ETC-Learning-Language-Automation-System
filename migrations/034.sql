-- Near-duplicates share their opening. A trigram index on the first 200 characters finds candidates in
-- milliseconds; comparing whole texts against every cluster took seconds per post.
ALTER TABLE duplicate_clusters ADD COLUMN IF NOT EXISTS head text GENERATED ALWAYS AS (left(normalized, 200)) STORED;
CREATE INDEX IF NOT EXISTS duplicate_clusters_head_idx ON duplicate_clusters USING gin (head gin_trgm_ops);
