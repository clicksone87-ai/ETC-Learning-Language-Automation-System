-- Federated Mastodon status links can have a different domain from their feed.
CREATE OR REPLACE FUNCTION evidence_fresh(src text, url text, published_at timestamptz, received_at timestamptz, as_of timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE
  WHEN src = 'youtube' OR url ~* '^https?://([a-z0-9-]+\.)*(youtube\.com|youtu\.be)\.?([/?#]|$)' THEN false
  WHEN url ~* '^https?://([a-z0-9-]+\.)*(facebook\.com|fb\.com|instagram\.com|threads\.(net|com)|x\.com|twitter\.com|bsky\.app|reddit\.com|redd\.it|linkedin\.com|t\.me|telegram\.me|mastodon\.social|lemmy\.world|lemmy\.ml|news\.ycombinator\.com|stackexchange\.com|tiktok\.com)\.?([/?#]|$)'
    OR url ~* '^https?://[^/]+/(@[^/]+|users/[^/]+/statuses)/[0-9]+/?([?#]|$)'
    THEN published_at IS NOT NULL AND published_at BETWEEN as_of - interval '168 hours' AND as_of
  ELSE evidence_fresh(src,published_at,received_at,as_of)
 END
$$;
