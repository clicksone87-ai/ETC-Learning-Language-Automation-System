# Requirement inventory

IDs use the supplied specification line numbers. The status and evidence crosswalk below governs the checklist.

- R217 Target people who explicitly need English
- R218 Worldwide target market
- R219 All non-native / other-language speakers
- R220 All verified Evolving the Conversation services
- R221 Professional/corporate needs prioritized
- R222 General English only when actually offered
- R223 Inspect company website
- R224 Facebook highest-priority discovery source
- R225 Google/other search engines
- R226 Reddit
- R227 Bluesky
- R228 X / Twitter
- R229 Instagram
- R230 Threads
- R231 YouTube
- R232 Forums
- R233 RSS
- R234 Tutor-request platforms
- R235 Telegram
- R236 Inbound website forms
- R237 Manual CSV / URL import
- R238 Multilingual discovery
- R239 500 unique qualified/day experimental target
- R240 Separate qualified from contactable
- R241 Email communication
- R242 WhatsApp communication
- R243 Phone/social workflows
- R244 Human review before outbound messaging
- R245 No bulk personal-contact harvesting
- R246 No proxy/restriction-evasion design
- R247 Free-first system
- R248 No paid activation without approval
- R249 Gemini
- R250 Groq
- R251 OpenRouter free models
- R252 Automatic provider rotation
- R253 Configurable provider quotas
- R254 Never wait when cloud quota is exhausted
- R255 Offline deterministic writing
- R256 Personalized email/messages
- R257 Own trained AI model later
- R258 Reviewed/anonymized/licensed training data
- R259 LoRA/QLoRA or justified alternative
- R260 No Ollama
- R261 Local inference without Ollama
- R262 Model evaluation
- R263 Model rollback
- R264 Optional separate training service
- R265 Classification and scoring
- R266 Deduplication
- R267 Source evidence
- R268 Company knowledge base
- R269 Source health
- R270 Queues / scheduler
- R271 Logs
- R272 Analytics
- R273 CRM
- R274 Draft-review system
- R275 AI quota dashboard
- R276 Training-data UI
- R277 Model-management UI
- R278 Docker
- R279 Local Windows / WSL2
- R280 Secrets management
- R281 Persistence
- R282 Backup/restore
- R283 Tests / QA
- R284 Evaluate TypeScript/Node
- R285 Evaluate Go
- R286 Evaluate Rust
- R287 Python only where justified
- R288 Evaluate SvelteKit
- R289 Evaluate Vue/Nuxt
- R290 Evaluate Next/React
- R291 Do not blindly choose Python/React
- R292 Website-matched dark UI
- R293 Responsive UI
- R294 Accessibility
- R295 Visual regression/QA
- R296 Isolate conflicting repositories
- R297 Adapter contract tests
- R298 Codex handles GitHub integration
- R299 Codex discovers additional repos
- R300 Codex asks you only for required keys/permissions/critical decisions
- R301 Codex continues independent tasks while blocked
- R302 All 11 user repo URLs preserved

- R303 Preserve all previously recommended repository URLs
- R304 Report only executed tests
- R305 No fabricated leads

## Status and evidence crosswalk

IDs below refer to the inventory above. Gate numbers refer to the acceptance criteria reproduced below. A tested row is limited to the stated environment and inputs. See [executed tests](testing-report.md), [open issues](project-status.md) and [deployment](deployment.md).

|Requirements|Gates|Result and evidence|
|---|---|---|
|R217–R223|9, 10, 12|Local prototype. Site pages inspected in-app. src/intent.ts and migrations/001.sql separate learning demand from workplace fit. Six knowledge entries, including inactive events. No unrestricted geographic or service claim.|
|R224|6, 8|Partial. Facebook highest source priority. Managed Page contract tested with simulated comments. Five isolated helper probes passed. No live credentials or broad social collection.|
|R225–R235|6, 8|Partial. See [connector matrix](source-connectors.md). Public release feed transport verified. Google via approved metasearch. Social endpoints tested by payload fixtures. X limited to approved imports. No live tutor, forum or community feed pilot.|
|R236–R238|6, 9|Owner input needed for a real website bridge. CSV, URL plus evidence and multilingual query fixtures tested. Language patterns require field validation. Translation is supplied by an operator.|
|R239–R240|13, 30|Distinct qualification and contact permission verified. No production volume sample. [Benchmarks](benchmark-report.md).|
|R241–R246|13, 14|Human evidence, channel-specific drafts and notes, review decisions, manual event logging, suppression and opt-out implemented. No transport for external delivery. No private-account, proxy or unrestricted harvesting path.|
|R247–R254|15–18, 24|Three provider clients, configurable rolling ceilings, recorded response limits and immediate fallback tested with mocks. Real credentials unavailable. Account billing cannot be independently enforced if owner configuration is inaccurate. Paid connectors absent.|
|R255–R256|19|Offline drafts tested in four languages. Personalization uses controlled need, service, audience and context fields. No open-ended cloud copy generation.|
|R257–R264|20–23|CPU tone classifier, reviewed feature export, split versioning, isolated training profile, evaluation, registry, deployment and rollback tested with toy examples. No generative weights, production training corpus or GPU integration. Excluded runtime absent.|
|R265–R268|9–12|Rules with evidence, configurable weights, hash, URL, source ID and fuzzy clustering. Similar supplied translations are review hints. Full multilingual embedding dedup and calibrated confidence remain open.|
|R269–R272|8, 27|Source health, seven job classes, scheduler, leases, checkpoints, circuit pauses, audit events and database charts. Market is metadata. No general per-job cron editor or sustained multitenant load test.|
|R273–R277|14, 18, 21–23|Native CRM uses 15 stages. Detail and workflow screens implemented. Provider and model dashboards read database state. Some management flows tested at API level only.|
|R278–R283|1–5, 25–28, 31, 33|Docker Desktop stack built and healthy. Four migrations. Login and state verified after restart. Separate restore smoke passed. No destructive live restore test. Single-user security review documented.|
|R284–R291|1, 4|[Decision record](architecture.md). Small Vue, React and Svelte client entry points measured. Go, Rust, full SSR frameworks and alternative workflow engines compared qualitatively. No full cross-stack performance comparison.|
|R292–R295|4, 5, 27, 29|Dark responsive screens, keyboard controls, selected bulk review and filters. Desktop, tablet and mobile screenshots reviewed. Chromium comparison and overview axe checks passed. Optional light theme added 16 December: header toggle, saved per browser, axe and screenshot checked at 1440 px. No full assistive-technology matrix.|
|R296–R299|7, 8, 32|[Repository register](repository-evaluation.md). Restricted helpers tested separately with no network. No incompatible scraper dependencies bundled. Most research candidates evaluated statically. No remote GitHub push.|
|R300–R305|7, 25, 28–30, 32|Optional owner credentials requested once. Local work proceeded independently. Direct URL comparison found 31 of 31. Separate Group C contains 25. Synthetic records labeled and excluded from live dashboard counts.|

## Acceptance criteria

1. Docker core stack starts successfully.
2. Database migrations complete.
3. Data survives restart.
4. Dashboard loads.
5. Dark branded UI passes visual review.
6. At least the authorized/testable sources are functioning.
7. Every named repository has a documented disposition.
8. Source failure does not crash the application.
9. Multilingual demand classification works on test fixtures.
10. Non-demand posts are rejected.
11. Dedup works.
12. Qualification reasons are visible.
13. Qualified and contactable states are separate.
14. CRM works.
15. Gemini adapter exists and is tested where credentials are available.
16. Groq adapter exists and is tested where credentials are available.
17. OpenRouter adapter exists and is tested where credentials are available.
18. External AI quota exhaustion triggers fallback correctly.
19. Offline rule writing works without internet.
20. Ollama is absent.
21. Company-model training pipeline is documented and smoke tested when
    hardware permits.
22. Local model inference uses a non-Ollama runtime.
23. Model evaluation and rollback exist.
24. Paid services cannot activate accidentally.
25. Secrets are absent from Git.
26. Backups work.
27. Tests have actually been executed.
28. Results are recorded in testing-report.md.
29. Synthetic data is labeled.
30. No fabricated lead-volume claims exist.
31. Security review is documented.
32. Repository-license review is documented.
33. Exact startup instructions work.
