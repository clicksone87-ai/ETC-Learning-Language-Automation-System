-- Learners asking for speaking practice and help in their own words.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrs','"speak English fluently" | "English speaking practice" | "English conversation partner" | "practice speaking English" | "improve my spoken English" | "English fluency" | "learning English" | "help me with my English" | "struggling with English"','en',120)
ON CONFLICT DO NOTHING;
