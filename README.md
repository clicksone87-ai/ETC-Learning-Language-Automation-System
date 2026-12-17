# Evolving the Conversation
## Global English Lead Intelligence

Local review workspace for explicit English-learning requests. It preserves evidence, measures demand separately from permission, and prepares drafts for a human reviewer. The default installation collects no external posts and sends no messages.

### Start on Windows

Run in this directory with Docker Desktop running in Linux container mode.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

Open [the local dashboard](http://localhost:4317). Access relies on loopback and Host, Origin and JSON header checks. There is no login. Anyone with access to this workstation can use the dashboard. Keep .env.local private.

### Review a request

1. The six tabs are Overview, Leads, WhatsApp, Social DMs, Gmail drafts and Contacted. Check the original evidence, reasons, age and service. Flag false positives and assign a service only if it fits.
2. Confirm permission for the specific contact. Profile links, search snippets and legacy auto-grants require evidence. Suppression overrides permission.
3. Edit and approve each local message. Only an approved real email can be copied to Gmail Drafts via IMAP. WhatsApp, social and Gmail links require approval. No automatic delivery exists. Record actual manual contact. Removal suppresses the references and preserves contacted history.
4. Open the worker status in the header for source health and AI quotas. Imports, advanced CRM actions and model management use the local API. Use synthetic fixtures only in etc_test.

### Discovery and cost

New installations start with discovery off. Existing settings are preserved. Worldwide collection uses 24 hours for social posts and seven days for other sources. Undated social posts stay excluded. [Source rules](docs/source-connectors.md) describe dated evidence and the limited exceptions for undated records. Metered sources require CONFIRMED_FREE_SOURCES and billing-disabled accounts. Cloud variants require AI_FREE_ONLY and CONFIRMED_FREE_PROVIDERS. Offline rules work without a subscription. YouTube remains excluded.

### Operations

```powershell
.\scripts\diagnose.ps1
.\scripts\test.ps1
.\scripts\backup.ps1
.\scripts\logs.ps1
.\scripts\stop.ps1
```

The [deployment guide](docs/deployment.md) covers restore, provider keys, safe test isolation, development and training. Run Compose directly with `docker compose --env-file .env.local`. No paid path is required.

### Review material

- [Project status](docs/project-status.md) and [progress](PROGRESS.md)
- [Management summary](docs/management-summary.md) and [requirements](docs/requirements-traceability.md)
- [Architecture](docs/architecture.md), [connectors](docs/source-connectors.md) and [repository review](docs/repository-evaluation.md)
- [Services](docs/company-knowledge.md), [drafts](docs/rule-engine.md) and [provider routing](docs/ai-routing.md)
- [Security](docs/security.md), [permission](docs/privacy-and-contactability.md) and [costs](docs/cost-analysis.md)
- [Model training](docs/model-training.md) and [evaluation](docs/model-evaluation.md)
- [Executed tests](docs/testing-report.md) and [benchmarks](docs/benchmark-report.md)

The experimental 500-per-day goal has no production validation. This prototype is for a trusted local workstation.
