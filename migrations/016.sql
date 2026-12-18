-- The same social account can have different public and message URLs.
-- Check both spellings even if only a legacy fingerprint survives. Never
-- copy permission, rewrite the original evidence or merge account records.
CREATE OR REPLACE FUNCTION contact_suppressed(ref text) RETURNS boolean LANGUAGE plpgsql STABLE AS $$
DECLARE
  canonical text := lower(normalized_contact(ref));
  keys text[] := ARRAY[contact_hash(ref),contact_hash(canonical)];
  profile text[];
  roots text[];
  root text;
  url text;
BEGIN
  IF canonical ~ '^\+[1-9][0-9]{6,14}$' THEN
    keys := array_append(keys,contact_hash(substr(canonical,2)));
  ELSIF canonical LIKE 'https://%' THEN
    profile := regexp_match(canonical,'^https://(instagram\.com|ig\.me/m|reddit\.com/u|reddit\.com/user|x\.com|twitter\.com|t\.me|telegram\.me)/([a-z0-9_.-]+)$');
    IF profile IS NOT NULL THEN
      roots := CASE
        WHEN profile[1] IN ('instagram.com','ig.me/m') THEN ARRAY['instagram.com','ig.me/m']
        WHEN profile[1] IN ('reddit.com/u','reddit.com/user') THEN ARRAY['reddit.com/u','reddit.com/user']
        WHEN profile[1] IN ('x.com','twitter.com') THEN ARRAY['x.com','twitter.com']
        ELSE ARRAY['t.me','telegram.me'] END;
      FOREACH root IN ARRAY roots LOOP
        url := root || '/' || profile[2];
        keys := keys || ARRAY[contact_hash('https://'||url),contact_hash('https://'||url||'/'),
          contact_hash('https://www.'||url),contact_hash('https://www.'||url||'/')];
      END LOOP;
    END IF;
  END IF;
  RETURN EXISTS(SELECT 1 FROM suppression_list WHERE fingerprint=ANY(keys));
END
$$;

-- Retain legacy records but do not allow malformed or multi-recipient email
-- grants to be used for writing, approval, logging or a Gmail handoff.
CREATE OR REPLACE VIEW channels AS
 SELECT c.*,p.status,p.evidence,
    coalesce(p.status='Granted' AND p.confirmed AND NOT b.blocked,false) allowed,
    (NOT b.blocked AND (p.status IS NULL OR (p.status='Granted' AND NOT p.confirmed))) needs_permission
 FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id
 CROSS JOIN LATERAL (SELECT contact_suppressed(c.contact_ref) OR
    (c.channel IN ('WhatsApp','Phone') AND normalized_contact(c.contact_ref) !~ '^\+[1-9][0-9]{6,14}$') OR
    (c.channel='Email' AND (length(c.contact_ref)>254 OR c.contact_ref !~*
      $email$^(?!\.)(?!.*\.\.)[a-z0-9_'+.\-]*[a-z0-9_+\-]@([a-z0-9][a-z0-9\-]*\.)+[a-z]{2,}$$email$)) blocked) b;
