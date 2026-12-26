-- Work, interview, parent and team requests. A parent's request stays review only.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrs','"business English" | "English for work" | "English job interview" | "English for my son" | "English for my daughter" | "English for kids" | "English classes for adults" | "English training for employees"','en',120)
ON CONFLICT DO NOTHING;
