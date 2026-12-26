-- Partner requests qualify often when they name English or an exam. Reddit search ANDs the bare word.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrs','"speaking partner" english | "speaking partner" ielts | "practice partner" english | "study partner" ielts | "study buddy" english | "language partner" english','en',120)
ON CONFLICT DO NOTHING;
