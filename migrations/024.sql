-- 19 Dec 2026: replacement X keyword search and an Instagram route on the shared Apify free credit.
-- Both stay inactive until their ids are added to CONFIRMED_FREE_SOURCES.
INSERT INTO languages VALUES ('en','English'),('es','Spanish'),('pt','Portuguese'),('fr','French'),
 ('de','German'),('ar','Arabic'),('hi','Hindi'),('ur','Urdu'),('tr','Turkish'),('ja','Japanese'),
 ('vi','Vietnamese'),('id','Indonesian'),('ko','Korean')
ON CONFLICT DO NOTHING;
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
 ('apifyxs','X search (Apify)','actor',true,4),('apifyig','Instagram reels (Apify)','actor',true,4)
ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('apifyxs',true),('apifyig',true)
ON CONFLICT DO NOTHING;
-- Paid actors run a curated phrase list. Kind 'actor' keeps start-up seeding from adding every search phrase.
UPDATE sources SET kind='actor' WHERE id IN ('apifyfb','apifyli');

-- The adapter now paces spend over Apify's usage cycle and ranks actors by qualified
-- results per dollar. Intervals offer about 10% more runs than the budget allows so
-- the pace is what binds; monthly_cap is only a run-count ceiling.
-- Planned: Facebook 20 x $0.095, LinkedIn 48 x $0.04, X 48 x $0.006, Instagram 72 x $0.01.
-- X stays within the actor's free allowance of 1,000 results a month (48 x 20).
INSERT INTO source_configs(source,interval_min,monthly_cap) VALUES ('apifyxs',900,48),('apifyig',600,80)
ON CONFLICT DO NOTHING;
UPDATE source_configs SET interval_min=2160,monthly_cap=24 WHERE source='apifyfb';
UPDATE source_configs SET interval_min=900,monthly_cap=60 WHERE source='apifyli';

-- Strongest learner-request wording per platform. Other existing actor phrases are
-- disabled, not deleted, so their run history and evidence stay linked.
WITH curated(source,lang,phrase) AS (VALUES
 ('apifyfb','en','need an English tutor'),('apifyfb','en','looking for an English tutor'),
 ('apifyfb','en','looking for English teacher'),('apifyfb','en','IELTS tutor needed'),
 ('apifyfb','en','spoken English classes'),('apifyfb','en','help with English speaking'),
 ('apifyfb','en','PTE coaching'),('apifyfb','en','OET preparation'),
 ('apifyfb','ur','English tutor chahiye'),('apifyfb','ur','انگلش ٹیچر چاہیے'),
 ('apifyfb','hi','इंग्लिश टीचर चाहिए'),('apifyfb','hi','mujhe English seekhni hai'),
 ('apifyfb','ar','أبحث عن مدرس إنجليزي'),('apifyfb','es','busco profesor de inglés'),
 ('apifyfb','pt','procuro professor de inglês'),('apifyfb','id','cari guru bahasa Inggris'),
 ('apifyfb','vi','tìm gia sư tiếng Anh'),('apifyfb','tr','İngilizce öğretmeni arıyorum'),
 ('apifyli','en','looking for an English tutor'),('apifyli','en','need an English tutor'),
 ('apifyli','en','looking for a business English tutor'),('apifyli','en','need English coaching for client calls'),
 ('apifyli','en','need help speaking English in meetings'),('apifyli','en','IELTS tutor needed'),
 ('apifyli','en','OET preparation'),('apifyli','en','PTE coaching'),
 ('apifyli','es','busco profesor de inglés para el trabajo'),('apifyli','pt','procuro aulas de inglês para o trabalho'),
 ('apifyli','de','ich suche Englischunterricht für den Beruf'),('apifyli','fr','je cherche un prof d’anglais pour le travail'),
 ('apifyxs','en','need English tutor'),('apifyxs','en','looking for English teacher'),
 ('apifyxs','en','IELTS tutor needed'),('apifyxs','en','spoken English classes'),
 ('apifyxs','en','help with English speaking'),('apifyxs','en','PTE coaching'),
 ('apifyxs','en','OET preparation'),('apifyxs','en','recommend an English tutor'),
 ('apifyxs','es','busco profesor de inglés'),('apifyxs','pt','procuro professor de inglês'),
 ('apifyxs','ar','أبحث عن مدرس إنجليزي'),('apifyxs','ur','English tutor chahiye'),
 ('apifyxs','ja','英会話を習いたい'),('apifyxs','ko','영어 선생님 구합니다'),
 ('apifyxs','tr','İngilizce öğretmeni arıyorum'),('apifyxs','id','cari guru bahasa Inggris'),
 ('apifyig','en','ieltsspeaking'),('apifyig','en','oetpreparation'),('apifyig','en','ptepreparation'),
 ('apifyig','en','spokenenglish'),('apifyig','en','englishtutor'),('apifyig','es','aprenderingles'),
 ('apifyig','pt','inglesonline'),('apifyig','ar','تعلم_الانجليزية'),('apifyig','id','belajarbahasainggris'),
 ('apifyig','tr','ingilizce'),('apifyig','ja','英会話')
), kept AS (
 INSERT INTO discovery_queries(source,phrase,lang) SELECT source,phrase,lang FROM curated
 ON CONFLICT (source,phrase,lang,market) DO UPDATE SET enabled=true RETURNING id
)
UPDATE discovery_queries SET enabled=false
 WHERE source IN ('apifyfb','apifyli','apifyxs','apifyig') AND id NOT IN (SELECT id FROM kept);
