-- Compare legacy post paths with indexed links without rewriting evidence or merging comments.
CREATE FUNCTION facebook_group_key(link text) RETURNS text LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT CASE WHEN link !~* '[?&](reply_comment_id|comment_id)=' THEN
    lower(parts[1]) || '/' || parts[2]
  END
  FROM (SELECT regexp_match(link,
    '^https?://(?:(?:www|m|web|mbasic|touch|mobile)\.)?facebook\.com\.?/groups/([\w.-]{1,100})/(?:posts|permalink)/([\w-]{1,80})/?(?:[?#]|$)') AS parts) matched
$$;
CREATE INDEX raw_events_facebook_post ON raw_events(facebook_group_key(url))
  WHERE facebook_group_key(url) IS NOT NULL;
