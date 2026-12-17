CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE TABLE roles(id text PRIMARY KEY);
INSERT INTO roles VALUES ('admin'),('reviewer');
CREATE TABLE users(id serial PRIMARY KEY, login text UNIQUE NOT NULL, role text REFERENCES roles);
INSERT INTO users(login,role) VALUES('owner','admin');
CREATE TABLE sessions(hash text PRIMARY KEY, owner int REFERENCES users, expires timestamptz NOT NULL);
CREATE TABLE settings(key text PRIMARY KEY, value jsonb NOT NULL);
INSERT INTO settings VALUES ('paused','false'),('retention_days','90'),('min_score','50'),('weights','[30,20,15,15,5,5,5,5]');
CREATE TABLE audit_logs(id serial PRIMARY KEY, actor text DEFAULT 'owner', action text NOT NULL, ref text, created timestamptz DEFAULT now());
CREATE TABLE company_knowledge(id text PRIMARY KEY, name text NOT NULL, description text, audience text, benefits text, wording text, cta text, url text, webpage text, active boolean DEFAULT true, verified boolean DEFAULT true, valid_from date DEFAULT current_date, valid_until date);
INSERT INTO company_knowledge (id,name,description,audience,benefits,wording,cta,webpage) VALUES
('professional','Professional English','Individual practice with practical feedback','Professionals','Workplace vocabulary and confident participation','professional English coaching','Would you like to discuss your goals in an individual consultation?','/professionals'),
('corporate','Corporate English','Level-based small groups with optional individual support','Companies and their teams','Clearer meetings and stronger collaboration','corporate English programs','Would a corporate consultation be helpful for your team?','/companies/program'),
('assessment','Diagnostic assessments','Evaluation of current levels and learning priorities','Employers','Identify communication gaps','professional English assessments','Would you like to discuss an assessment for your team?','/companies'),
('workshop','Corporate workshops','Focused workplace communication sessions','Teams','Guided practice for specific skills','workplace English workshops','Would you like to discuss a private workshop?','/companies'),
('coaching','Coaching for key roles','Practice for interviews, leadership and presentations','Professionals in visible roles','Structured preparation for important conversations','professional English coaching','Would you like to talk through your goals?','/companies'),
('events','Events','Interactive professional practice sessions','Professionals','Practice real workplace situations','professional events','Would you like to check the events page?','/events');
UPDATE company_knowledge SET active=false WHERE id='events';
UPDATE company_knowledge SET url='https://www.evolvingtheconversation.com/', webpage='https://www.evolvingtheconversation.com'||webpage;
CREATE TABLE sources(id text PRIMARY KEY,name text UNIQUE,kind text NOT NULL,enabled boolean DEFAULT false,priority int DEFAULT 1);
INSERT INTO sources(id,name,kind,enabled,priority) VALUES
('facebook','Facebook','page',false,10),('search','Web search','search',false,5),('google','Google','import',false,4),('bluesky','Bluesky','search',false,4),('reddit','Reddit','search',false,4),('x','X / Twitter','import',false,2),('instagram','Instagram','import',false,2),('threads','Threads','search',false,3),('youtube','YouTube','search',false,3),('forum','Public forums','feed',false,3),('rss','RSS / Atom','feed',false,3),('tutor','Tutor requests','feed',false,3),('community','Communities','feed',false,3),('telegram','Telegram','bot',false,3),('inbound','Website enquiries','inbound',false,5),('owned','Owned conversations','import',true,3),('manual','Manual URL','import',true,3),('csv','CSV import','import',true,3);
CREATE TABLE source_configs(source text PRIMARY KEY REFERENCES sources, interval_min int DEFAULT 180, last_poll timestamptz, failures int DEFAULT 0, retry_after timestamptz);
INSERT INTO source_configs(source) SELECT id FROM sources;
CREATE TABLE source_credentials_metadata(source text PRIMARY KEY REFERENCES sources,authorized boolean DEFAULT false);
INSERT INTO source_credentials_metadata SELECT id,enabled FROM sources;
CREATE TABLE languages(id text PRIMARY KEY,name text NOT NULL);
CREATE TABLE discovery_queries(id serial PRIMARY KEY,source text REFERENCES sources, phrase text NOT NULL, lang text REFERENCES languages, market text DEFAULT 'Global', enabled boolean DEFAULT false, interval_min int DEFAULT 360, next_run timestamptz DEFAULT now(),checkpoint text, UNIQUE(source,phrase,lang,market));
CREATE TABLE discovery_runs(id serial PRIMARY KEY,source text REFERENCES sources,query_id int REFERENCES discovery_queries,created timestamptz DEFAULT now(),results int DEFAULT 0,candidates int DEFAULT 0,qualified int DEFAULT 0,duplicates int DEFAULT 0,latency int, failure text);
CREATE INDEX ON discovery_runs(source,created DESC);
CREATE VIEW source_health AS SELECT source,max(created) FILTER(WHERE failure IS NULL) success,max(created) FILTER(WHERE failure IS NOT NULL) failed, sum(results)::int items,sum(qualified)::int qualified,round(sum(duplicates)*100.0/nullif(sum(results),0),1) duplicate_pct, round(avg(latency)) latency,(array_agg(failure ORDER BY created DESC) FILTER(WHERE failure IS NOT NULL))[1] failure FROM discovery_runs GROUP BY source;
CREATE TABLE organizations(id serial PRIMARY KEY,name text UNIQUE);
CREATE TABLE crm_status(name text PRIMARY KEY, position serial);
INSERT INTO crm_status(name) SELECT unnest(ARRAY['New','Processing','Qualified','Review','Contactable','Drafted','Approved','Contacted','Replied','Interested','Consultation','Converted','Not interested','Suppressed','Archived']);
CREATE TABLE duplicate_clusters(id serial PRIMARY KEY, digest text UNIQUE NOT NULL, normalized text NOT NULL);
CREATE INDEX ON duplicate_clusters USING gin(normalized gin_trgm_ops);
CREATE TABLE opportunities(id serial PRIMARY KEY,cluster int UNIQUE REFERENCES duplicate_clusters ON DELETE CASCADE, source text REFERENCES sources, created timestamptz DEFAULT now(),lang text REFERENCES languages, country text,geo_evidence text,service text REFERENCES company_knowledge,org int REFERENCES organizations,qualified boolean NOT NULL,stage text REFERENCES crm_status,review_status text DEFAULT 'Pending',synthetic boolean DEFAULT false);
CREATE INDEX ON opportunities(created DESC);
CREATE INDEX ON opportunities(stage);
CREATE TABLE raw_events(id serial PRIMARY KEY,run int REFERENCES discovery_runs,source text REFERENCES sources,external_id text,url text,body text NOT NULL,digest text NOT NULL,published timestamptz,created timestamptz DEFAULT now(),opportunity int REFERENCES opportunities ON DELETE CASCADE);
CREATE INDEX ON raw_events(source,external_id);
CREATE INDEX ON raw_events(digest);
CREATE INDEX ON raw_events(url);
CREATE INDEX ON raw_events(opportunity);
CREATE TABLE opportunity_evidence(event int PRIMARY KEY REFERENCES raw_events ON DELETE CASCADE,reason text NOT NULL,duplicate boolean);
CREATE TABLE translations(opportunity int REFERENCES opportunities ON DELETE CASCADE,lang text REFERENCES languages,body text,method text, PRIMARY KEY(opportunity,lang));
CREATE TABLE classifications(opportunity int PRIMARY KEY REFERENCES opportunities ON DELETE CASCADE,intent text,confidence numeric,need text,reasons text[],matched text);
CREATE TABLE lead_scores(opportunity int PRIMARY KEY REFERENCES opportunities ON DELETE CASCADE,score int CHECK(score BETWEEN 0 AND 100),breakdown jsonb);
CREATE TABLE contact_channels(id serial PRIMARY KEY,opportunity int REFERENCES opportunities ON DELETE CASCADE,channel text NOT NULL, contact_ref text NOT NULL, UNIQUE(opportunity,channel));
CREATE TABLE contact_permissions(channel_id int PRIMARY KEY REFERENCES contact_channels ON DELETE CASCADE,status text CHECK(status IN ('Granted','Revoked')),evidence text NOT NULL,updated timestamptz DEFAULT now());
CREATE TABLE suppression_list(fingerprint text PRIMARY KEY,created timestamptz DEFAULT now());
CREATE TABLE rule_templates(lang text REFERENCES languages,version int,parts jsonb NOT NULL,created timestamptz DEFAULT now(),PRIMARY KEY(lang,version));
CREATE TABLE prompt_versions(version int PRIMARY KEY,body text);
INSERT INTO prompt_versions VALUES(1,'Select only verified wording from the supplied options. Return JSON with subject and body.');
CREATE TABLE ai_providers(id text PRIMARY KEY);
INSERT INTO ai_providers VALUES('gemini'),('groq'),('openrouter'),('local'),('rules');
CREATE TABLE ai_models(provider text REFERENCES ai_providers, name text,PRIMARY KEY(provider,name));
CREATE TABLE ai_usage(id serial PRIMARY KEY,provider text REFERENCES ai_providers,model text,status text,tokens int DEFAULT 0,cost numeric DEFAULT 0,ms int,created timestamptz DEFAULT now());
CREATE INDEX ON ai_usage(provider,created DESC);
CREATE TABLE quota_windows(provider text PRIMARY KEY REFERENCES ai_providers,until_at timestamptz,remaining text,reset_info text,retry_after text);
CREATE TABLE communication_drafts(id serial PRIMARY KEY,opportunity int REFERENCES opportunities ON DELETE CASCADE,channel_id int REFERENCES contact_channels ON DELETE CASCADE,kind text,provider text REFERENCES ai_providers,subject text,body text,version int,status text DEFAULT 'Pending',created timestamptz DEFAULT now());
CREATE TABLE communication_reviews(id serial PRIMARY KEY,draft int REFERENCES communication_drafts ON DELETE CASCADE,decision text,correction text,reviewer int REFERENCES users DEFAULT 1,created timestamptz DEFAULT now());
CREATE TABLE communication_events(id serial PRIMARY KEY,opportunity int REFERENCES opportunities ON DELETE CASCADE,draft int REFERENCES communication_drafts ON DELETE SET NULL,kind text,note text,created timestamptz DEFAULT now());
CREATE TABLE training_examples(id serial PRIMARY KEY,draft int REFERENCES communication_drafts ON DELETE CASCADE,provenance text,lang text,channel text,service text,quality int,license text,input text,output text,digest text UNIQUE,eligible boolean,created timestamptz DEFAULT now());
CREATE TABLE datasets(id serial PRIMARY KEY,name text UNIQUE,created timestamptz DEFAULT now());
CREATE TABLE dataset_rows(dataset int REFERENCES datasets ON DELETE CASCADE,example int REFERENCES training_examples ON DELETE CASCADE,split text,PRIMARY KEY(dataset,example));
CREATE TABLE training_runs(id serial PRIMARY KEY,dataset int REFERENCES datasets,config jsonb,status text,log text,checkpoint text,created timestamptz DEFAULT now());
CREATE TABLE model_registry(id serial PRIMARY KEY,run int REFERENCES training_runs,artifact jsonb,created timestamptz DEFAULT now());
CREATE TABLE model_evaluations(id serial PRIMARY KEY, model int REFERENCES model_registry,baseline int REFERENCES model_registry,metrics jsonb,passed boolean,created timestamptz DEFAULT now());
CREATE TABLE model_deployments(id serial PRIMARY KEY,model int REFERENCES model_registry,previous int REFERENCES model_registry,action text,created timestamptz DEFAULT now());
CREATE TABLE worker_jobs(id serial PRIMARY KEY,queue text NOT NULL,payload jsonb,key text UNIQUE,priority int DEFAULT 1,source text REFERENCES sources,state text DEFAULT 'ready',attempts int DEFAULT 0,run_at timestamptz DEFAULT now(),lease timestamptz,error text,created timestamptz DEFAULT now());
CREATE INDEX ON worker_jobs(state,run_at);
CREATE TABLE heartbeats(name text PRIMARY KEY,seen timestamptz DEFAULT now());
