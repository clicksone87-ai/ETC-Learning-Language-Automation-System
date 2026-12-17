-- Service assignment and explicit validation of learner intent are independent.
ALTER TABLE opportunities ADD COLUMN demand_confirmed_at timestamptz;

-- All three actors share the same account. Conservatively reserve ten cents
-- for each known attempt before switching to the shared runtime ledger.
INSERT INTO api_usage(provider,month,calls)
SELECT 'apify:cents',month,sum(calls)*10 FROM api_usage
 WHERE provider IN ('search:apifyfb','search:apifyli','search:apifyx')
 GROUP BY month ON CONFLICT DO NOTHING;
