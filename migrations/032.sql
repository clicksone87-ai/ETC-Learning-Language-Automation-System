-- Reddit learner communities and the owner's Facebook groups through Apify, paid from the owner's Apify budget.
-- Both stay inactive until their ids are added to CONFIRMED_FREE_SOURCES.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('apifyrd','Reddit learner communities (Apify)','actor',true,4),
 ('apifyfg','Facebook groups (Apify)','actor',true,4)
ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('apifyrd',true),('apifyfg',true)
ON CONFLICT DO NOTHING;
-- The dollar pace in the adapter is what binds; monthly_cap is only a run-count ceiling.
INSERT INTO source_configs(source,interval_min,monthly_cap) VALUES ('apifyrd',5,3000),('apifyfg',5,1500)
ON CONFLICT DO NOTHING;
-- Each phrase is one batch: subreddit names for Reddit, a six-group slice of FACEBOOK_GROUPS for Facebook.
-- Reddit is charged per post, so short gaps cost little; each Facebook run also pays a start fee.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrd','EnglishLearning','en',30),
 ('apifyrd','IELTS TOEFL PTE OET','en',30),
 ('apifyrd','learnEnglishOnline EnglishTutor EnglishGrammar ENGLISH','en',30),
 ('apifyfg','groups 1','en',120),('apifyfg','groups 2','en',120),('apifyfg','groups 3','en',120),
 ('apifyfg','groups 4','en',120),('apifyfg','groups 5','en',120),('apifyfg','groups 6','en',120),
 ('apifyfg','groups 7','en',120),('apifyfg','groups 8','en',120),('apifyfg','groups 9','en',120),
 ('apifyfg','groups 10','en',120),('apifyfg','groups 11','en',120)
ON CONFLICT DO NOTHING;
