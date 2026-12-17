-- Charge historical metered search attempts conservatively before enforcing
-- new per-attempt reservations. Older Google runs did not identify the route.
INSERT INTO api_usage(provider,month,calls)
SELECT 'search:'||r.source,date_trunc('month',r.created)::date,count(*)::int
FROM discovery_runs r JOIN source_configs c ON c.source=r.source
WHERE c.monthly_cap IS NOT NULL AND NOT r.synthetic
GROUP BY r.source,date_trunc('month',r.created)::date
ON CONFLICT(provider,month) DO NOTHING;
