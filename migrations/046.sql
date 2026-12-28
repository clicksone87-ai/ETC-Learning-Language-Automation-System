-- Keep the mailbox observation separate from the manual communication log.
ALTER TABLE communication_drafts
  ADD COLUMN gmail_message_id text,
  ADD COLUMN gmail_presence text CHECK (gmail_presence IN ('Drafts','Sent match','Missing')),
  ADD COLUMN gmail_checked_at timestamptz;

-- Revoke training eligibility even for examples added before the request was withdrawn.
CREATE FUNCTION invalidate_draft_example() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE training_examples SET eligible=false WHERE draft=NEW.id AND eligible;
  RETURN NEW;
END
$$;
CREATE TRIGGER invalidate_draft_example AFTER UPDATE OF status ON communication_drafts
  FOR EACH ROW WHEN (NEW.status='Revoked' AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION invalidate_draft_example();
UPDATE training_examples e SET eligible=false FROM communication_drafts d
  WHERE e.draft=d.id AND e.eligible AND d.status='Revoked';
