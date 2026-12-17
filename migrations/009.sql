-- 17 Dec 2026: measured Apify cost per run (Facebook $0.095, LinkedIn $0.04, X $0.003). Caps keep the month near $4.30 of the $5 credit.
UPDATE source_configs SET monthly_cap=20,interval_min=2160 WHERE source='apifyfb';
UPDATE source_configs SET monthly_cap=40,interval_min=1080 WHERE source='apifyli';
UPDATE source_configs SET monthly_cap=280,interval_min=150 WHERE source='apifyx';
