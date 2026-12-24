-- 24 Dec 2026: the owner asked for every source to be polled each minute.
-- Monthly caps, account checks, the Apify dollar pace and failure backoffs still apply.
UPDATE source_configs f SET interval_min=1 FROM sources s
 WHERE s.id=f.source AND s.kind IN ('search','tags','feed','page');
-- Stack Exchange allows 300 requests a day from one address without an app key.
UPDATE source_configs SET interval_min=6 WHERE source='stackexchange';
-- Actors are paced by dollars; a short interval lets the pace decide.
UPDATE source_configs f SET interval_min=5 FROM sources s WHERE s.id=f.source AND s.kind='actor';
-- Hashtag feeds refill slowly. Revisit each tag at least hourly instead of every six hours.
UPDATE discovery_queries SET interval_min=least(interval_min,60) WHERE source IN ('mastodon','ighashtags');
