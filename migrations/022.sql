-- Preserve the existing per-channel policy. A manual thread reply also
-- depends on the original evidence and any withdrawals on this request.
CREATE VIEW direct_channel_checks AS
 SELECT c.*,p.status,p.evidence,
    coalesce(p.status='Granted' AND p.confirmed AND NOT b.blocked,false) allowed,
    (NOT b.blocked AND (p.status IS NULL OR (p.status='Granted' AND NOT p.confirmed))) needs_permission
 FROM contact_channels c LEFT JOIN contact_permissions p ON p.channel_id=c.id
 CROSS JOIN LATERAL (SELECT contact_suppressed(c.contact_ref) OR
    (c.channel IN ('WhatsApp','Phone') AND normalized_contact(c.contact_ref) !~ '^\+[1-9][0-9]{6,14}$') OR
    (c.channel='Social' AND NOT valid_social_ref(c.contact_ref)) OR
    (c.channel='Email' AND (length(c.contact_ref)>254 OR c.contact_ref !~*
      $email$^(?!\.)(?!.*\.\.)[a-z0-9_'+.\-]*[a-z0-9_+\-]@([a-z0-9][a-z0-9\-]*\.)+[a-z]{2,}$$email$)) blocked) b;

CREATE OR REPLACE VIEW channels AS
 SELECT h.id,h.opportunity,h.channel,h.contact_ref,h.status,h.evidence,
   h.allowed AND b.available AS allowed, h.needs_permission AND b.available AS needs_permission
 FROM direct_channel_checks h
 CROSS JOIN LATERAL (SELECT CASE WHEN h.channel <> 'Platform reply' THEN true ELSE
   coalesce(h.contact_ref=(SELECT e.url FROM raw_events e WHERE e.opportunity=h.opportunity ORDER BY e.id LIMIT 1),false)
   AND NOT EXISTS (SELECT 1 FROM direct_channel_checks sibling
     WHERE sibling.opportunity=h.opportunity AND sibling.id<>h.id AND NOT (sibling.allowed OR sibling.needs_permission))
 END AS available) b;
