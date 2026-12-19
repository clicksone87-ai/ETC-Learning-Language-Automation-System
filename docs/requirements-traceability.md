# Requirement inventory · 19 December 2026

The original IDs and acceptance wording are preserved. Each requirement has one status for the local candidate. A verified fixture proves only that fixture. Browser evidence applies to Chromium. See [execution evidence](testing-report.md), [actual yield](benchmark-report.md) and [handoff](../HANDOFF.md).

**Current scope** · Version `439ff1f` on 022 retains the 31/33 evidence score and all 89 classifications. The owner replaced the earlier throughput target with 250 per rolling day. Historical records and the original 33 criteria are retained. See [current measurement](benchmark-report.md) and [access report](lead-operations.md).

## Scoring the original 33 criteria

Each criterion earns one point when supported for its stated scope. No partial points. The broader requirement inventory is counted separately. Code weight and production readiness cannot be inferred from this percentage.

**Takeover at 5482fa8** earned 27/33 (81.8%) on reconstructed evidence. Prior passing runs and source inspection supported most local gates. Six lacked sufficient proof or had a demonstrated defect. Gate 8 had an uncaught gzip decoding path, 10 admitted promotional results, 12 omitted reasons from the six tabs, 13 allowed inferred profiles, 14 allowed reopening or logging closed records, and 24 lacked sufficient usage safeguards. This supports the approximate 80% estimate within this rubric. No baseline suite was rerun on a separate checkout.

**Earlier local deployment at 10caf3d** earns 31/33 (93.9%) on the same evidence rules. Gates 10 and 24 remain partial. Gates 15–17 include dated earlier generation results plus current client tests and account/model metadata. If fresh generation in this session is required, the verified count is 28/33 (84.8%). Gate 9 counts the project’s specified multilingual fixture checks. Generalization is weak on independent samples. Counting gate 9 as partial for that reason would reduce the score to 30/33 with dated provider evidence. See the [four evaluations](benchmark-report.md) at `82741c9`. No new live generation calls were made at that checkpoint. The owner subsequently approved the local upgrade to 017. The same gates apply to this deployment. The 021 planning calls test phrase selection separately from message writing.

|Gates|Candidate status|Evidence|
|---|---|---|
|1–5|Completed and verified|Isolated startup, migrations 001–017, restart, Chromium navigation and visual review.|
|6–8|Completed and verified|Permitted source read, 76 register entries and contained source failures. Limited to testable routes.|
|9|Completed and verified|All 137 seed phrases and the 40-language exam checks pass. The latest replay missed 31 of 60 former holdout positives. See R265.|
|10|Partially completed|Rejected all 60 non-requests on two previously inspected synthetic samples. Still missed 31 requests. No production precision estimate.|
|11–14|Completed and verified|Concurrent dedup, reasons in the drawer, specific permission evidence, editing, approval, rejection and CRM history.|
|15–17|Completed and verified|Three adapters, per-provider valid output fixtures, current read-only credential checks and earlier generation evidence.|
|18–20|Completed and verified|Queued throttling, offline writing and excluded-runtime scan.|
|21–23|Completed and verified|CPU classifier only. Synthetic pipeline, inference, evaluation and rollback.|
|24|Partially completed|Opt-ins, last-slot contention, shared ceilings and durable reservations tested. Vendor overage, balance and billing controls unverified.|
|25–28|Completed and verified|Known-value and token pattern scans of working files and normal Git history, isolated restore, executed suites and dated reporting. Scope in security.md.|
|29–33|Completed and verified|Labeled synthetic inputs, no unsupported volume claim, security and license records, setup and start scripts on a disposable copy with isolated database, image, project and port names.|

## Requirement statuses

Completed and verified **62** · Implemented but unverified **4** · Partially completed **17** · Pending **0** · Blocked **1** · Deferred **5**

|ID|Original requirement|Status|Evidence or remaining work|
|---|---|---|---|
|R217|Target people who explicitly need English|Partially completed|Current regression replay found 29 of 60 positives in previously inspected samples. Representative live labels are missing.|
|R218|Worldwide target market|Completed and verified|Global queries, no geographic restriction, workplace weights and a required service match for drafts.|
|R219|All non-native / other-language speakers|Partially completed|40 search and writing languages plus Roman Hindi and Urdu forms. Mixed-language recall remains incomplete.|
|R220|All verified Evolving the Conversation services|Completed and verified|Dated website review and company_knowledge seed, six entries including inactive events. No new website crawl.|
|R221|Professional/corporate needs prioritized|Completed and verified|Global queries, no geographic restriction, workplace weights and a required service match for drafts.|
|R222|General English only when actually offered|Completed and verified|Global queries, no geographic restriction, workplace weights and a required service match for drafts.|
|R223|Inspect company website|Completed and verified|Dated website review and company_knowledge seed, six entries including inactive events. No new website crawl.|
|R224|Facebook highest-priority discovery source|Partially completed|Page adapter has priority 10. Authorized search and rotating groups have successful and failed live runs.|
|R225|Google/other search engines|Partially completed|SearXNG previously returned results and subsequently encountered an engine CAPTCHA. Tavily returned 20 hits on the verified basic route.|
|R226|Reddit|Blocked|Session or authorized OAuth access unavailable for a live check.|
|R227|Bluesky|Completed and verified|Bluesky payload tests and successful pilot runs. Older records age out.|
|R228|X / Twitter|Partially completed|The publisher retired the Apify X keyword actor. Dispatch is blocked. Direct account and community routes lack credentials or IDs.|
|R229|Instagram|Partially completed|24 public items, three verified timestamps, none fresh. Professional media comments use fixtures.|
|R230|Threads|Implemented but unverified|Synthetic token and response tests passed. No approved live Threads sample.|
|R231|YouTube|Deferred|Excluded by owner decision. Source and queries disabled.|
|R232|Forums|Implemented but unverified|Synthetic forum feed checks passed. No current end-to-end authorized forum sample.|
|R233|RSS|Completed and verified|RSS/Atom transport history, fixture checkpoint, CSV and URL evidence tests.|
|R234|Tutor-request platforms|Implemented but unverified|Synthetic tutor Atom feed checks passed. Live access unverified.|
|R235|Telegram|Implemented but unverified|Synthetic dedicated chat, offset replay, missing date and media handling passed. No live bot or approved chat exercised.|
|R236|Inbound website forms|Partially completed|Authenticated retry and opt-in export fixtures passed. The real website and first-party export remain unconnected.|
|R237|Manual CSV / URL import|Completed and verified|RSS/Atom transport history, fixture checkpoint, CSV and URL evidence tests.|
|R238|Multilingual discovery|Partially completed|All 40 have IELTS and TOEFL queries. 40 distinct planner languages verified after midnight retry correction. Five stored language labels and no verified countries.|
|R239|250 unique qualified/day experimental target|Partially completed|Owner revised operating target to 250. At 01:17 PKT on 19 December, four daily candidates, 13 current, zero permitted. Sustained throughput unproven.|
|R240|Separate qualified from contactable|Completed and verified|Demand confirmation, service assignment and contact evidence are separate. Browser grant, revocation and false positives tested.|
|R241|Email communication|Partially completed|Local review and simulated save passed. The worker opened Gmail Drafts read-only on 18 December. Zero email channels. Live save awaits a permitted, approved email.|
|R242|WhatsApp communication|Partially completed|WhatsApp and social link builders, phone templates and CRM logging. No outbound or device delivery test.|
|R243|Phone/social workflows|Partially completed|WhatsApp and social link builders, phone templates and CRM logging. No outbound or device delivery test.|
|R244|Human review before outbound messaging|Completed and verified|Review approval required for mailbox save and channel links. Rechecked permission and suppression. No automatic sends.|
|R245|No bulk personal-contact harvesting|Completed and verified|No bulk contact export or evasion feature added. Extraction and limited review paths inspected. External libraries remain a trust boundary.|
|R246|No proxy/restriction-evasion design|Completed and verified|Source requests still go directly to approved hosts. Local-only catalogue replicas passed cache and failover checks. External libraries remain a trust boundary.|
|R247|Free-first system|Completed and verified|Local offline templates in 40 languages, verified-service match and constrained variants.|
|R248|No paid activation without approval|Partially completed|Opt-ins, shared ceilings and rollback-safe attempt reservations tested. External billing controls and balances unverified.|
|R249|Gemini|Completed and verified|Client tests, earlier live generation and 14 validated planning selections on 021.|
|R250|Groq|Completed and verified|Client tests, earlier live generation and 13 validated GPT-OSS planning selections after an HTTP 400.|
|R251|OpenRouter free models|Completed and verified|Free model checks, fixtures and earlier generation. Both live 021 planning attempts returned 429. Current generation is unverified.|
|R252|Automatic provider rotation|Completed and verified|Simulated timeouts, 402, 429, rejected responses and quota exhaustion moved to another provider or local rules.|
|R253|Configurable provider quotas|Completed and verified|Local and provider-managed modes, durable 2,000-token reservations, multi-day waits and full pool tested.|
|R254|Never wait when cloud quota is exhausted|Completed and verified|Timeout, 402, 429, invalid output, quota filtering and immediate offline routing tested.|
|R255|Offline deterministic writing|Completed and verified|Local offline templates in 40 languages, verified-service match and constrained variants.|
|R256|Personalized email/messages|Completed and verified|Local offline templates in 40 languages, verified-service match and constrained variants.|
|R257|Own trained AI model later|Deferred|Custom generative training and adapter evaluation belong to a separate milestone.|
|R258|Reviewed/anonymized/licensed training data|Partially completed|Reviewed, licensed feature pipeline exercised with synthetic rows. No production training corpus.|
|R259|LoRA/QLoRA or justified alternative|Deferred|Custom generative training and adapter evaluation belong to a separate milestone.|
|R260|No Ollama|Completed and verified|Excluded runtime absent. Optional offline CPU tone classifier, evaluation, registry and rollback smoke tested.|
|R261|Local inference without Ollama|Completed and verified|Excluded runtime absent. Optional offline CPU tone classifier, evaluation, registry and rollback smoke tested.|
|R262|Model evaluation|Completed and verified|Excluded runtime absent. Optional offline CPU tone classifier, evaluation, registry and rollback smoke tested.|
|R263|Model rollback|Completed and verified|Excluded runtime absent. Optional offline CPU tone classifier, evaluation, registry and rollback smoke tested.|
|R264|Optional separate training service|Completed and verified|Excluded runtime absent. Optional offline CPU tone classifier, evaluation, registry and rollback smoke tested.|
|R265|Classification and scoring|Partially completed|29/60 synthetic positives and zero false alarms among 60 negatives after error analysis. New blind and human-labeled evaluation needed.|
|R266|Deduplication|Completed and verified|Source IDs, digests, URLs, similar text, concurrent replay and retained original evidence tested.|
|R267|Source evidence|Completed and verified|Source IDs, digests, URLs, similar text, concurrent replay and retained original evidence tested.|
|R268|Company knowledge base|Completed and verified|Dated website review and company_knowledge seed, six entries including inactive events. No new website crawl.|
|R269|Source health|Completed and verified|Healthy worker on 019. Empty and stale runs distinguished from access failures. See the current source report.|
|R270|Queues / scheduler|Completed and verified|Heartbeat, source state, scheduler, failure logs and lease recovery. Single-worker scope.|
|R271|Logs|Completed and verified|Heartbeat, source state, scheduler, failure logs and lease recovery. Single-worker scope.|
|R272|Analytics|Completed and verified|Current counts, confirmation status, coverage gaps, service matches and nullable legacy review counts checked.|
|R273|CRM|Completed and verified|Six tabs, aggregate reporting, workflow actions and contacted history tested locally.|
|R274|Draft-review system|Completed and verified|Approval edits, stale and suppressed recipients, duplicate jobs and IMAP retry tested locally. Live read-only access verified. See R241 for mailbox saves.|
|R275|AI quota dashboard|Completed and verified|Worker status opens read-only quotas, source health and confirmation totals. Refresh, keyboard and phone width checked.|
|R276|Training-data UI|Deferred|Model operations remain API-only under the simplified dashboard decision.|
|R277|Model-management UI|Deferred|Model operations remain API-only under the simplified dashboard decision.|
|R278|Docker|Completed and verified|Windows Docker Desktop, isolated startup, persistence, backup, recovery and regression runs.|
|R279|Local Windows / WSL2|Completed and verified|Windows Docker Desktop, isolated startup, persistence, backup, recovery and regression runs.|
|R280|Secrets management|Partially completed|Scoped Compose environment and Git scans. Shared database role and third-party session access remain.|
|R281|Persistence|Completed and verified|Disposable restart retained the synthetic opportunity. Compared original columns in 46 tables during the 010 to 017 deployment. Only migration and usage history changed.|
|R282|Backup/restore|Completed and verified|All eight live backup hashes and access checks passed. Isolated etc_test restored one synthetic opportunity and 17 migrations. No live or offsite restore.|
|R283|Tests / QA|Completed and verified|63/63 isolated Node tests, 3/3 Chromium journeys and six scraper cases. See testing-report.md for scope.|
|R284|Evaluate TypeScript/Node|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R285|Evaluate Go|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R286|Evaluate Rust|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R287|Python only where justified|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R288|Evaluate SvelteKit|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R289|Evaluate Vue/Nuxt|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R290|Evaluate Next/React|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R291|Do not blindly choose Python/React|Completed and verified|Existing architecture decision record and comparison. No new stack selection.|
|R292|Website-matched dark UI|Completed and verified|Dark six-tab dashboard, inspected 390/820/1440 comparisons and synthetic review drawer.|
|R293|Responsive UI|Completed and verified|Dark six-tab dashboard, inspected 390/820/1440 comparisons and synthetic review drawer.|
|R294|Accessibility|Partially completed|Focused keyboard and axe checks pass. No complete assistive technology matrix.|
|R295|Visual regression/QA|Completed and verified|Dark six-tab dashboard, inspected 390/820/1440 comparisons and synthetic review drawer.|
|R296|Isolate conflicting repositories|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R297|Adapter contract tests|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R298|Codex handles GitHub integration|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R299|Codex discovers additional repos|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R300|Codex asks you only for required keys/permissions/critical decisions|Completed and verified|Coordinator continued around blocked integrations. Dated evidence, isolated fixtures and measured cohort only.|
|R301|Codex continues independent tasks while blocked|Completed and verified|Coordinator continued around blocked integrations. Dated evidence, isolated fixtures and measured cohort only.|
|R302|All 11 user repo URLs preserved|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R303|Preserve all previously recommended repository URLs|Completed and verified|All three registers preserved. 31/20/25 dispositions, isolated fallback and adapter checks.|
|R304|Report only executed tests|Completed and verified|Coordinator continued around blocked integrations. Dated evidence, isolated fixtures and measured cohort only.|
|R305|No fabricated leads|Completed and verified|Coordinator continued around blocked integrations. Dated evidence, isolated fixtures and measured cohort only.|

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
