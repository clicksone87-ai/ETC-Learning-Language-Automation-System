-- Five more Reddit learner communities and a Reddit-wide search for learners' own words, both through Apify.
-- Posts a day on 26 Dec: r/LearningEnglish about 19, r/WriteStreakEN 13, r/grammar 7, r/ingles and r/DuolingoEnglishTest 2.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES ('apifyrs','Reddit search (Apify)','actor',true,4)
ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('apifyrs',true)
ON CONFLICT DO NOTHING;
INSERT INTO source_configs(source,interval_min,monthly_cap) VALUES ('apifyrs',5,1500)
ON CONFLICT DO NOTHING;
-- Every run pays a start fee and checkpoints by its newest post, so two larger batches every two hours buy the same posts.
-- The oldest checkpoint of the three batches it replaces loses no post. It waits an hour so the new communities go first.
INSERT INTO discovery_queries(source,phrase,lang,interval_min,checkpoint,next_run)
SELECT 'apifyrd','EnglishLearning IELTS PTE TOEFL OET learnEnglishOnline EnglishTutor EnglishGrammar ENGLISH','en',120,
  (SELECT min(checkpoint) FROM discovery_queries WHERE source='apifyrd' AND checkpoint LIKE 't:%'), now()+interval '1 hour'
ON CONFLICT DO NOTHING;
UPDATE discovery_queries SET enabled=false WHERE source='apifyrd'
  AND phrase IN ('EnglishLearning','IELTS TOEFL PTE OET','learnEnglishOnline EnglishTutor EnglishGrammar ENGLISH');
-- New communities start 36 hours back, inside one run's charge limit and the seven days a social post stays fresh.
INSERT INTO discovery_queries(source,phrase,lang,interval_min,checkpoint) VALUES
 ('apifyrd','LearningEnglish WriteStreakEN grammar ingles DuolingoEnglishTest','en',120,
  't:'||to_char((now()-interval '36 hours') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
ON CONFLICT DO NOTHING;
-- One batch searches 12 languages. Fresh databases seed this row only after migrations.
INSERT INTO languages VALUES('und','Unknown') ON CONFLICT DO NOTHING;
-- Quoted phrases and title words. Loose words matched any post that mentions English.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrs','"learn English" | "improve my English" | "practice my English" | "practise my English" | "English tutor" | "spoken English" | "English speaking partner" | title:english title:learn','en',120),
 ('apifyrs','title:ielts | title:toefl | title:pte | "Duolingo English Test" | title:celpip | title:toeic','en',120),
 ('apifyrs','"aprender inglés" | "aprender ingles" | "aprender inglês" | "Englisch lernen" | "apprendre l''anglais" | "imparare l''inglese" | "nauka angielskiego" | "engels leren" | "belajar bahasa inggris" | "ingilizce öğrenmek" | "học tiếng anh" | "учить английский"','und',120)
ON CONFLICT DO NOTHING;
