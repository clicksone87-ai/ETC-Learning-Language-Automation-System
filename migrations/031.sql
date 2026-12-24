-- Aliases only widen opt-outs. Never use this identity to grant or copy permission.
CREATE FUNCTION suppression_identity(ref text) RETURNS text LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE
  url text := lower(normalized_contact(ref));
  account text;
  post text;
BEGIN
  account := substring(url FROM '^https://ell\.stackexchange\.com/users/([1-9][0-9]*)(?:/[-\w]+)?$');
  IF account IS NOT NULL THEN RETURN 'https://ell.stackexchange.com/users/' || account; END IF;
  account := substring(url FROM '^https://(?:facebook\.com|fb\.com|m\.me)/([a-z0-9][a-z0-9_.]*)$');
  IF account IN ('groups','watch','messages','marketplace','help','share','login','reel','story',
                 'posts','photo','profile.php','events','pages','people','videos','friends','settings') THEN
    RETURN NULL;
  END IF;
  IF account IS NULL THEN
    account := substring(url FROM '^https://(?:facebook\.com|fb\.com)/profile\.php\?id=([1-9][0-9]*)$');
  END IF;
  IF account IS NOT NULL THEN RETURN 'https://facebook.com/' || account; END IF;
  -- Do not reduce a comment or reply to its parent post.
  post := facebook_group_key(url);
  IF post IS NOT NULL AND url !~ '[?&](?:reply_)?comment_id(?:[=&#]|$)' AND url !~ '[?].*%[0-9a-f]{2}' THEN
    RETURN 'https://facebook.com/groups/' || split_part(post,'/',1) || '/posts/' || split_part(post,'/',2);
  END IF;
  RETURN NULL;
END
$$;

-- Preserve a non-reversible identity before retention removes the original slug or tracking URL.
CREATE FUNCTION retain_suppression_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO suppression_list(fingerprint,created)
  SELECT contact_hash(suppression_identity(c.contact_ref)), NEW.created
  FROM contact_channels c
  WHERE NEW.fingerprint IN (contact_hash(c.contact_ref),contact_hash(normalized_contact(c.contact_ref)))
    AND suppression_identity(c.contact_ref) IS NOT NULL
    AND NEW.fingerprint <> contact_hash(suppression_identity(c.contact_ref))
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END
$$;

INSERT INTO suppression_list(fingerprint,created)
SELECT contact_hash(suppression_identity(c.contact_ref)),min(s.created)
FROM contact_channels c JOIN suppression_list s
  ON s.fingerprint IN (contact_hash(c.contact_ref),contact_hash(normalized_contact(c.contact_ref)))
WHERE suppression_identity(c.contact_ref) IS NOT NULL
GROUP BY 1 ON CONFLICT DO NOTHING;

CREATE TRIGGER retain_suppression_identity AFTER INSERT ON suppression_list
FOR EACH ROW EXECUTE FUNCTION retain_suppression_identity();

CREATE OR REPLACE FUNCTION contact_suppressed(ref text) RETURNS boolean LANGUAGE plpgsql STABLE AS $$
DECLARE
  canonical text := lower(normalized_contact(ref));
  keys text[] := ARRAY[contact_hash(ref),contact_hash(canonical)];
  identity_url text;
  profile text[];
  roots text[];
  root text;
  url text;
  account text;
  post text;
BEGIN
  IF canonical ~ '^\+[1-9][0-9]{6,14}$' THEN
    keys := array_append(keys,contact_hash(substr(canonical,2)));
  ELSIF canonical LIKE 'https://%' THEN
    identity_url := suppression_identity(ref);
    IF identity_url IS NOT NULL THEN
      keys := keys || ARRAY[contact_hash(identity_url),contact_hash(identity_url || '/')];
      account := substring(identity_url FROM '^https://facebook\.com/([a-z0-9_.]+)$');
      post := facebook_group_key(identity_url);
      IF account IS NOT NULL THEN
        roots := ARRAY['facebook.com/','fb.com/','m.me/'];
        IF account ~ '^[1-9][0-9]*$' THEN
          roots := roots || ARRAY['facebook.com/profile.php?id=','fb.com/profile.php?id='];
        END IF;
        FOREACH root IN ARRAY roots LOOP
          url := root || account;
          keys := keys || ARRAY[contact_hash('https://'||url),contact_hash('https://'||url||'/'),
            contact_hash('https://www.'||url),contact_hash('https://www.'||url||'/')];
        END LOOP;
      ELSIF post IS NOT NULL THEN
        FOREACH root IN ARRAY ARRAY['','www.','m.','web.','mbasic.','touch.','mobile.'] LOOP
          url := 'https://' || root || 'facebook.com/groups/' || split_part(post,'/',1);
          FOREACH account IN ARRAY ARRAY['/posts/','/permalink/'] LOOP
            keys := keys || ARRAY[contact_hash(url||account||split_part(post,'/',2)),
              contact_hash(url||account||split_part(post,'/',2)||'/')];
          END LOOP;
        END LOOP;
      END IF;
    END IF;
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
