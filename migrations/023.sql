-- Company prospects lane, authorised by the owner on 19 Dec 2026. Places come
-- from OpenStreetMap and each company's own website. A domain is kept here
-- even after its lead is deleted or swept, so it is never prospected twice.
-- Disabled until the owner or coordinator enables it in Sources.
INSERT INTO sources(id,name,kind,enabled,priority) VALUES ('companies','Company prospects','prospects',false,1) ON CONFLICT DO NOTHING;
INSERT INTO source_configs(source,interval_min) VALUES ('companies',15) ON CONFLICT DO NOTHING;
INSERT INTO source_credentials_metadata(source,authorized) VALUES ('companies',true) ON CONFLICT DO NOTHING;
CREATE TABLE company_prospects(
  domain text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  country text NOT NULL,
  city text,
  website text NOT NULL,
  osm_ref text,
  osm_email text,
  osm_phone text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','prospect','no_email','unreachable','robots','suppressed','duplicate')),
  email text,
  phone text,
  evidence_url text,
  opportunity int REFERENCES opportunities ON DELETE SET NULL,
  synthetic boolean NOT NULL DEFAULT false,
  created timestamptz NOT NULL DEFAULT now(),
  checked timestamptz
);
CREATE UNIQUE INDEX company_prospects_email ON company_prospects(email) WHERE email IS NOT NULL;
CREATE INDEX company_prospects_pending ON company_prospects(country,category,created) WHERE status='pending';
CREATE INDEX company_prospects_checked ON company_prospects(checked) WHERE status='prospect';
CREATE INDEX company_prospects_opportunity ON company_prospects(opportunity);
CREATE TABLE company_areas(
  country text NOT NULL,
  category text NOT NULL,
  collected timestamptz NOT NULL DEFAULT now(),
  places int NOT NULL DEFAULT 0,
  PRIMARY KEY(country,category)
);
