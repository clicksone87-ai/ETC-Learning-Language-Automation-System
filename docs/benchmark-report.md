# Benchmarks · 15 December 2026

## Experimental business target

The target is 500 unique qualified requests in a day. It is not a forecast. Production discovery is off. The local database had no discovery runs or opportunity records at the authenticated verification. The numbers below describe that empty operating state.

|Measure|Result|
|---|---|
|Raw, unique, qualified and contactable today|0, 0, 0, 0|
|Duplicate rate, qualification rate and conversion rate|Undefined with no observations|
|Source contribution, reliability, language mix and evidenced countries|No live demand sample|
|Search and AI quotas|No provider balance measured. No approved live account was required or used.|
|Live acquisition costs|No paid service invoked. Hardware, power and labor costs were not estimated.|

No daily yield can be extrapolated from local throughput. The present constraint is authorized input and relevant supply. Coverage also depends on source approval, platform quotas, polling intervals, result windows, language quality, duplicates and human validation. Report a multi-day UTC cohort with reviewed false positives and missed opportunities before judging the target.

## Engineering samples

- Final Compose integration test processed **50 synthetic requests in 578 ms** using one ingestion transaction. The Node test process reported 127,127,552 bytes resident immediately after that batch. A host run of the same size took 1,416 ms. These short samples include PostgreSQL writes. They exclude external collection, human review and real-world variation.
- The final queued three-provider exhaustion case completed in **55 ms** with mocked responses. Actual cloud latency is unmeasured.
- A live [public release feed](https://github.com/microsoft/playwright/releases.atom) gave ten software releases in 2,374 ms on the host. This was a transport and parsing check. No prospect records were created.
- A single Docker stats observation around backup QA showed 43.93 MiB web, 39.20 MiB worker and 51.92 MiB PostgreSQL. The corresponding CPU samples were 0.00%, 0.01% and 0.08%. These are brief observations, not a sustained load test or upper bounds.
- Host hardware, frontend probe and selection rationale are in [architecture](architecture.md). Vite bundle sizes are in [testing](testing-report.md).

## Further measurement

Use identical owner-approved query sets across approved sources and languages. Report eligible results per request, per hour and per cost, together with each provider's failure and cooldown counts. Track classification precision, recall and F1 on an independently reviewed multilingual sample. Compare semantic duplicate methods only on labeled pairs, especially cross-language lookalikes. Avoid budgets based solely on raw hits or requests per second.
