-- Serper's 2,500 free credits never renew. The owner wants every free credit used, so Google may spend what is left this month.
UPDATE source_configs SET monthly_cap=2500 WHERE source='google';
