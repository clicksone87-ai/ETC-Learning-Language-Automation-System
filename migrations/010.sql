-- 17 Dec 2026: owner rule, social posts at most 24 hours old and everything else at most 7 days.
-- Crawl4AI search returns no dates and cannot filter by date, so every result would be dropped; it stays on as a page reader.
UPDATE sources SET enabled=false WHERE id='crawl4ai';
-- Facebook groups: owner's account reads 10 groups per hourly run (scrapers rotate through the list).
UPDATE source_configs SET interval_min=60 WHERE source='fbgroups';
