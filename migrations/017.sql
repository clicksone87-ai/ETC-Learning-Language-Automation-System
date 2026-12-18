-- Browsers can resolve a dot segment or an encoded path to a different
-- recipient than the stored reference. Keep legacy grants but block their use.
CREATE FUNCTION valid_social_ref(ref text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT ref ~* '^https://[^/]+/' AND ref !~* '([[:space:]\\]|/\.{1,2}(/|$)|%2e)' AND
   CASE WHEN ref ~* '^https://(www\.)?(x\.com|twitter\.com|telegram\.me|t\.me|instagram\.com|ig\.me|reddit\.com)([/:]|$)'
     THEN ref ~* '^https://(www\.)?((x|twitter)\.com/[a-z0-9_]{1,15}|(t|telegram)\.me/[a-z0-9_]{1,32}|(instagram\.com|ig\.me/m)/[a-z0-9_.]{1,30}|reddit\.com/(u|user)/[a-z0-9_-]{3,20})/?$'
     ELSE true END
$$;

CREATE OR REPLACE VIEW channels AS
 SELECT c.*,p.status,p.evidence,
    coalesce(p.status='Granted' AND p.confirmed AND NOT b.blocked,false) allowed,
    (NOT b.blocked AND (p.status IS NULL OR (p.status='Granted' AND NOT p.confirmed))) needs_permission
 FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id
 CROSS JOIN LATERAL (SELECT contact_suppressed(c.contact_ref) OR
    (c.channel IN ('WhatsApp','Phone') AND normalized_contact(c.contact_ref) !~ '^\+[1-9][0-9]{6,14}$') OR
    (c.channel='Social' AND NOT valid_social_ref(c.contact_ref)) OR
    (c.channel='Email' AND (length(c.contact_ref)>254 OR c.contact_ref !~*
      $email$^(?!\.)(?!.*\.\.)[a-z0-9_'+.\-]*[a-z0-9_+\-]@([a-z0-9][a-z0-9\-]*\.)+[a-z]{2,}$$email$)) blocked) b;
