# Project status · local pilot

|Phase|Status|Evidence or remaining boundary|
|---|---|---|
|A · Inventory and research|Reviewed|Empty workspace, host inventory, site navigation, 11 + 20 + 25 candidates. Static review except documented probes and integrated packages.|
|B · Foundation|Running locally|TypeScript, Vue, PostgreSQL, Docker, local owner authentication and dashboard.|
|C · Ingestion|Local and fixture tested|URL with evidence, CSV, feed parsing and normalized API contracts. Inbound needs an owner-controlled form bridge.|
|D · Intelligence|Rule prototype|24 language patterns, evidence, scoring, exact and trigram matching. Supplied translations and similar translation hints. No automatic translation model, embedding index or validated multilingual accuracy.|
|E · Operations|Local pilot|CRM, approvals, query schedules, stage queues, circuit pauses, health, logs and analytics. Single worker. No external CRM sync.|
|F · Drafting|Offline tested, cloud simulated|Four writing languages and approved variant selection. Real models, account quotas, billing isolation and output compatibility remain unverified.|
|G · Source coverage|Partial|Documented HTTP source adapters and authorized imports. No live social collection, X API, unrestricted Facebook search, arbitrary crawler, paid proxy or scraped session access.|
|H · Models|Small classifier demonstrated|Reviewed rows, dataset snapshots, CPU training, evaluation, explicit selection and rollback. No production model, generative LoRA training, GPU profile or commercial weight deployment.|
|I · QA|Local tests executed|See [testing report](testing-report.md). No multi-day load test, independent penetration test, image vulnerability scan or full browser matrix.|
|J · Deployment|Local only|Windows start, stop, logs, diagnostics, backups and recovery. No public deployment or outbound automation.|

The application runs without optional credentials. Leave the switches off until free-only access and platform scope are established. The dashboard does not fetch real-time provider account balances. Administrative logs are for a single local reviewer. The optional light theme is absent. Search, table filtering, safe bulk review and pagination exist, with some secondary lists limited to the latest 100 records.

The release does not claim all business acceptance gates. Live verification and actual demand volume remain open. See [requirements traceability](requirements-traceability.md) for individual gaps.
