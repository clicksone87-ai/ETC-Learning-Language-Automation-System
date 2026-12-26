-- Two more six-group slices of FACEBOOK_GROUPS for public learner groups that web search found asking for help.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyfg','groups 12','en',120),('apifyfg','groups 13','en',120)
ON CONFLICT DO NOTHING;
