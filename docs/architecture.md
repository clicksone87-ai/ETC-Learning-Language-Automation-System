# Architecture decision · 15 December 2026

Windows Docker Desktop with Ubuntu 24.04 WSL2, i5-8265U, eight logical processors, 7.79 GiB host RAM, 3.72 GiB Docker memory, 47.79 GiB free disk at inspection. Intel UHD 620 reports 1 GiB adapter RAM, shared graphics. A Docker NVIDIA runtime entry does not establish a usable NVIDIA GPU. No nvidia-smi on PATH.

## Selection

These are engineering tradeoffs. Only the small client bundle and the selected system were measured. All alternatives have Linux containers usable via WSL2. Native Go and Rust toolchains were absent.

|Choice|Speed and memory considerations|Integration, security, testing and ownership|
|---|---|---|
|Node 24 TS|I/O overlap, avoid CPU work on event loop|One typed protocol across UI, queue and APIs. Validate untrusted JSON at runtime. Built-in tests, Playwright. Small Linux base.|
|Go|Efficient concurrency, standalone binary|Strong types, go test, memory safety. Another schema and build system, less direct NLP support.|
|Rust|Tight allocation control, longer builds|Memory safety and cargo tests. Higher learning cost, many browser and ML bindings need external runtimes.|
|Python|Interpreter and wheel overhead|Excellent ML and crawler ecosystem, pytest. Dynamic input validation and conflicting native dependencies.|
|Hybrid|Extra process only for training|Node core plus optional isolated CPU trainer. Avoid distributing model weights.|
|SvelteKit|Small compiled client|Typed, browser tests, SSR adapters add server lifecycle, no SEO requirement.|
|Vue / Nuxt|Moderate client runtime|Vue SFC templates escape text, vue-tsc, Vite and Playwright. Choose Vue SPA. Nuxt SSR adds caching and authenticated data exposure risk.|
|Next / React|Largest client probe|Mature typed test ecosystem. Server components and server routing duplicate API responsibility.|
|PostgreSQL|Transactions, indexed trigram similarity, concurrent writers|FKs, locks and dump tooling. SQLite single writer complicates shared worker containers. No vector database until semantic recall is measured.|
|Redis + BullMQ|Fast queue with extra memory|Good TS tests and retries, separate persistence and credentials.|
|Celery / Prefect|Python workers or control plane|Useful for distributed training, extra broker or service with its own auth and maintenance.|
|SQL jobs / pg-boss|Polling costs database reads|Single transaction with domain writes. Custom bounded SQL queue for transparent leases, audit and query scheduling. pg-boss remains an alternative as throughput grows.|

The esbuild client probe bundled equivalent one-heading production entry points. Minified / gzip bytes were 66,835 / 26,477 for Vue, 222,758 / 69,095 for React, 54,359 / 20,349 for Svelte. This compares client runtimes only. Vue's templates, type checking and single deployment were preferred. No full framework latency comparison was run.

## Runtime

Browser → loopback web/API → PostgreSQL ← worker with scheduler. Network adapters share the normalized input contract. Only documented HTTP or owner-provided imports are eligible. Rejected scraper dependencies never enter core. Optional model tooling is isolated. The single-owner dashboard has no login. Loopback binding and request guards are required. The isolated Python scraper bridge and SearXNG expose no host ports. Writes require a same-origin JSON request. Reviewers separately collect evidence, establish permission, approve drafts and record manual outcomes.
