-- The owner wants every free search used. These still have December quota, so each runs as soon as its last run finishes.
UPDATE source_configs SET interval_min=0 WHERE source IN ('google','tavily','you');
