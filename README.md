# Evolving the Conversation
## Global English Lead Intelligence

Local review workspace for explicit English-learning requests. It preserves evidence, measures demand separately from permission, and prepares drafts for a human reviewer. The default installation collects no external posts and sends no messages.

### This workstation

The [dashboard](http://localhost:4317) runs on migration 022 with worldwide discovery enabled. The goal is 250 unique current candidates first seen in 24 hours. The [18:58 PKT measurement](docs/benchmark-report.md) recorded 12, with no verified contact channel. The [direct enquiry workflow](docs/learner-enquiries.md) accepts consented exports from a company form. The [reference library](http://127.0.0.1:4318/) includes seven tutoring board links. ETC keeps listings, research articles and learner requests separate. Check the [live access report](docs/lead-operations.md) for blocked accounts, country evidence and provider results.

This workstation uses AI_LIMIT_MODE=provider and AI_QUERY_PLANNING=true with free-only controls. Gemini, Groq and OpenRouter now prioritize distinct sets of languages. This installation also enables usage-checked Tavily basic search pacing. Local rules continue to draft when cloud services are unavailable. Open the status control in the header for recent planning outcomes. Actual discovery uses the existing connectors. The configured Gmail mailbox opened read-only on 19 December with zero drafts. A real save requires a qualified learner with service and email permission, then approval. No automatic sending.

Keep Docker Desktop running and the workstation awake for continuous discovery. The containers restart with Docker unless stopped manually. See the [deployment record](docs/testing-report.md) and [current handoff](HANDOFF.md).

### Start on Windows

For a new installation, run in this directory with Docker Desktop in Linux container mode. For older 010 installations, follow the [maintenance and backup instructions](docs/deployment.md) before starting new images. Startup applies migrations through 022.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

Open [the local dashboard](http://localhost:4317). Access relies on loopback and Host, Origin and JSON header checks. There is no login. Anyone with access to this workstation can use the dashboard. Keep .env.local private.

### Review a request

1. The six tabs are Overview, Leads, WhatsApp, Social DMs, Gmail drafts and Contacted. Check the original evidence, reasons, age and service. Use **Confirm learner request** only after checking the original request. Flag false positives and assign a service only if it fits. A positive judgment and a service assignment are separate decisions.
2. Open the original post to verify the request. Record permission for an existing profile or use **Add a verified contact or reply** for an email, a WhatsApp number with country code or a direct social profile. For a learner who invited replies on the platform, select **Reply on original post** and record the invitation. This option uses the stored direct post URL. Suppression overrides permission. Changing the recipient clears the form's evidence.
3. Choose **Save and prepare draft**. If a verified service is missing, save the contact and assign the service to start drafting.
4. Edit and approve each local message. Only an approved real email can be copied to Gmail Drafts via IMAP. WhatsApp, social and Gmail links require approval. For a thread reply, use Social DMs to copy the approved text and open the original post. No automatic delivery exists. Record actual manual contact. Removal suppresses the references and preserves contacted history.
5. Open the worker status in the header for the count of confirmed current requests, source health and AI quotas. Imports, advanced CRM actions and model management use the local API. Use synthetic fixtures only in etc_test.

### Discovery and cost

New installations start with discovery off. Existing settings are preserved. Worldwide collection uses seven days for social posts and up to 14 days for other web results. The 40 supported search and draft languages include Brazilian Portuguese, Italian, Spanish and Arabic. IELTS, TOEFL and other English exam requests are included. The target still measures new qualified candidates over 24 hours. Undated social posts stay excluded. [Source rules](docs/source-connectors.md) describe dated evidence and the limited exceptions for undated records. Metered sources require CONFIRMED_FREE_SOURCES and billing-disabled accounts. Cloud variants require AI_FREE_ONLY and CONFIRMED_FREE_PROVIDERS. Offline rules work without a subscription. YouTube remains excluded.

### Operations

```powershell
.\scripts\diagnose.ps1
.\scripts\test.ps1
.\scripts\backup.ps1
.\scripts\logs.ps1
.\scripts\stop.ps1
```

The [deployment guide](docs/deployment.md) covers restore, provider keys, safe test isolation, development and training. Run Compose directly with `docker compose --env-file .env.local`. No paid path is required.

### Measure outcomes

With Node 24, `node scripts/yield.ts` reports the previous 24 hours from the local Compose database. An optional past UTC cutoff reproduces a window. The report includes gaps between runs, duplicates, eligibility, inferred language, request type, service fit and the number of positive reviews when the field was available for the whole window. It only prints aggregates. `node scripts/intent-report.ts` evaluates labeled synthetic requests offline. The [benchmark report](docs/benchmark-report.md) explains the two measurements.

### Review material

- [Project status](docs/project-status.md) and [progress](PROGRESS.md)
- [Management summary](docs/management-summary.md) and [requirements](docs/requirements-traceability.md)
- [Architecture](docs/architecture.md), [connectors](docs/source-connectors.md) and [repository review](docs/repository-evaluation.md)
- [Services](docs/company-knowledge.md), [drafts](docs/rule-engine.md) and [provider routing](docs/ai-routing.md)
- [Security](docs/security.md), [permission](docs/privacy-and-contactability.md) and [costs](docs/cost-analysis.md)
- [Model training](docs/model-training.md) and [evaluation](docs/model-evaluation.md)
- [Executed tests](docs/testing-report.md) and [benchmarks](docs/benchmark-report.md)

The experimental 500-per-day goal has no production validation. This prototype is for a trusted local workstation.
