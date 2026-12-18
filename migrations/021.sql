-- Only reviewed phrase identifiers can be selected. Never persist model-generated
-- prose or contact details in the scheduling preference.
CREATE TABLE search_plans (
  provider text PRIMARY KEY REFERENCES ai_providers(id),
  attempted timestamptz NOT NULL DEFAULT now(),
  outcome text NOT NULL,
  selected text[] NOT NULL DEFAULT '{}'
);
