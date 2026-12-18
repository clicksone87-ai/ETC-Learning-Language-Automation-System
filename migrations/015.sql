-- A bare international number and the same number prefixed with '+' open
-- the same WhatsApp destination. Preserve the original record and block both.
CREATE OR REPLACE FUNCTION normalized_contact(ref text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE WHEN trim(ref) ~ '^\+?[0-9 ().-]+$'
    THEN '+' || regexp_replace(trim(ref),'[^0-9]','','g')
   WHEN trim(ref) ~* '^https://'
    THEN regexp_replace(regexp_replace(trim(ref),'^https://www\.','https://','i'),'/+$','')
   ELSE trim(ref) END
$$;

INSERT INTO suppression_list(fingerprint)
 SELECT contact_hash(normalized_contact(c.contact_ref)) FROM contact_channels c
 JOIN suppression_list s ON s.fingerprint=contact_hash(c.contact_ref)
 WHERE c.channel IN ('Phone','WhatsApp') ON CONFLICT DO NOTHING;

-- A retained fingerprint may outlive the original channel row.
CREATE FUNCTION contact_suppressed(ref text) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS(SELECT 1 FROM suppression_list WHERE fingerprint IN (
   contact_hash(ref), contact_hash(normalized_contact(ref)),
   CASE WHEN normalized_contact(ref) ~ '^\+[1-9][0-9]{6,14}$'
        THEN contact_hash(substr(normalized_contact(ref),2)) END))
$$;

CREATE OR REPLACE VIEW channels AS
 SELECT c.*,p.status,p.evidence,
    coalesce(p.status='Granted' AND p.confirmed AND NOT b.blocked,false) allowed,
    (NOT b.blocked AND (p.status IS NULL OR (p.status='Granted' AND NOT p.confirmed))) needs_permission
 FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id
 CROSS JOIN LATERAL (SELECT contact_suppressed(c.contact_ref) OR
    (c.channel IN ('WhatsApp','Phone') AND normalized_contact(c.contact_ref) !~ '^\+[1-9][0-9]{6,14}$') blocked) b;
