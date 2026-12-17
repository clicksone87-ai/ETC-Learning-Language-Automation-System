# Evolving the Conversation
## Global English Lead Intelligence

Local review workspace for explicit English-learning requests. It preserves evidence, measures demand separately from permission, and prepares drafts for a human reviewer. The default installation collects no external posts and sends no messages.

### Start on Windows

Run in this directory with Docker Desktop running in Linux container mode.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

Open [the local dashboard](http://localhost:4317). There is no login: the port only listens on this computer, and the server refuses requests from other sites. Keep .env.local out of Git. No email address or external API key is required. If PowerShell blocks the scripts, use the locally approved script policy for your machine.

The dashboard has six tabs: Overview, Leads, WhatsApp, Social DMs, Gmail drafts and Contacted. Click a lead to see the post, the contacts it shared, a pre-written message per contact, a Not contacted / Contacted switch and Delete. Mastodon, Lemmy, Bluesky, Hacker News, Stack Exchange, DuckDuckGo and Instagram hashtags run with no account. Search APIs (Tavily, Exa, SerpApi, SearchApi, You.com, Jina, Firecrawl, Crawl4AI, context.dev, Serper) and Apify (Facebook, LinkedIn, X posts) run on free allowances with a monthly cap each (migrations/008.sql, 009.sql). Keys go in .env.local (names in .env.example); then run start.ps1. YouTube is excluded.

Older review flow (API only):

1. Open **Import evidence**. Paste a permitted request and its URL. For a test, tick **Synthetic test record** and use “I need an English teacher to prepare for a job interview.”
2. Review the original, match, confidence and score. Only assign a service that applies. Unverified general English demand can stay in Review.
3. For authorized conversations, record the specific channel, contact reference and evidence of permission. For a synthetic test use only a made-up reference. Generate a draft and check it against the original.
4. Approval records a decision. External delivery is absent. Log a completed real manual contact separately. Suppression revokes permission.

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
