-- Carry legacy decisions forward without treating an inferred profile or
-- enriched page as proof that someone invited contact.
ALTER TABLE contact_permissions ADD COLUMN confirmed boolean NOT NULL DEFAULT true;
UPDATE contact_permissions SET confirmed=false
 WHERE evidence='Posted publicly by the person in this request';

CREATE FUNCTION contact_hash(ref text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
 SELECT encode(sha256(convert_to(lower(trim(ref)),'UTF8')),'hex')
$$;
CREATE FUNCTION normalized_contact(ref text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE WHEN trim(ref) ~ '^\+[0-9 .()-]+$'
    THEN regexp_replace(trim(ref),'[^+0-9]','','g')
   WHEN trim(ref) ~* '^https://'
    THEN regexp_replace(regexp_replace(trim(ref),'^https://www\.','https://','i'),'/+$','')
   ELSE trim(ref) END
$$;
INSERT INTO suppression_list
 SELECT contact_hash(normalized_contact(h.contact_ref)) FROM contact_channels h
 JOIN suppression_list s ON s.fingerprint=contact_hash(h.contact_ref) ON CONFLICT DO NOTHING;
CREATE OR REPLACE VIEW channels AS
 SELECT c.*,p.status,p.evidence,
    coalesce(p.status='Granted' AND p.confirmed AND NOT b.blocked,false) allowed,
    (NOT b.blocked AND (p.status IS NULL OR (p.status='Granted' AND NOT p.confirmed))) needs_permission
 FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id
 CROSS JOIN LATERAL (SELECT EXISTS(SELECT 1 FROM suppression_list s WHERE
   s.fingerprint IN (contact_hash(c.contact_ref),contact_hash(normalized_contact(c.contact_ref)))) blocked) b;
ALTER TABLE staging ADD COLUMN original_lengths jsonb;
INSERT INTO api_usage(provider,month,calls)
 SELECT 'lifetime:jina',date '2000-01-01',coalesce(sum(calls),0) FROM api_usage
 WHERE provider IN ('jina','search:jina') ON CONFLICT DO NOTHING;
