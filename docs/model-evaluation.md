# Evaluation and release control

Training jobs evaluate the two-tone classifier on validation and test splits. Each registry entry records a run and JSON checkpoint. Model evaluation shows the candidate, deterministic standard-tone baseline and previously selected model against the same test rows. Details include sample count, accuracy, warm-class precision, recall, F1, breakdown by language, elapsed evaluation time and serialized bytes. Artifact size is not runtime memory.

The deployment gate requires at least two test cases, strictly higher test accuracy than the standard rule, and at least current-model accuracy. The reference deployment must still match. Examine the small sample size, conflicting tone labels, language coverage and possible repeated inputs before deployment. Require an explicit owner action. Roll back from Model registry to reinstate the prior selection, including rules if no model preceded it. Model selection and rollback are audited. A backend flag independently controls whether inference runs.

The synthetic smoke uses deliberately repeated toy labels to check plumbing. Its scores have no business meaning. No production measures exist for language-level demand recall, model acceptance, hallucination rate or conversion.

For a future writing model, retain unseen company-approved tasks per language and channel. Blind reviewers should score relevance, grammar, stated problem, factual grounding, service correctness, language, personalization and CTA. Track unchanged approvals divided by total reviews, normalized edit distance on corrections, unsupported claim count divided by messages, median and p95 latency, and peak resident memory. Compare to the exact live template version and deployed checkpoint. These generative evaluation measures are a protocol, not an implemented generative benchmark.

## Hugging Face models for local inference · 17 December 2026

HF_TOKEN is stored in .env.local. None of the models below is gated, so the token is only needed for higher download limits. All run locally on CPU through ONNX (`@huggingface/transformers` in Node, no Python, no Ollama, no paid inference endpoints). Figures are from the model cards, not measured here yet.

|Task|Recommended model|License|Size · hardware|Why|
|---|---|---|---|---|
|Semantic search and near-duplicate detection|intfloat/multilingual-e5-small|MIT|118M params, ~120 MB int8 · CPU, ~10 ms per post|100 languages; 384-dim vectors fit Postgres arrays; same-request posts across platforms cluster above ~0.9 cosine.|
|Same, higher quality|BAAI/bge-m3|MIT|568M params, ~2.2 GB fp32 · CPU, ~80 ms per post|Better on long and mixed-language posts; use if e5-small misses duplicates.|
|Lead classification (second opinion)|e5-small vectors plus a logistic-regression head trained on owner-reviewed leads|MIT (vectors)|Head trains in seconds on CPU|Replaces today's centroid model with the same training flow (Training tab), fine-tuned on this system's own labels.|
|Zero-shot classification without training data|MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7|MIT|279M params · CPU, ~150 ms per post|Labels like "asks for an English teacher" vs "offers lessons" in 100 languages before enough reviewed leads exist.|
|Personalised message writing|Not recommended locally|—|1-3B instruct models (Qwen2.5-1.5B-Instruct, Apache-2.0; SmolLM2-1.7B-Instruct, Apache-2.0) write 2-5 tokens/s on CPU|Too slow and too loose for outreach wording. Writing stays: free cloud model picks between approved templates, offline rule engine as fallback.|

Not implemented yet: wiring e5-small into dedup and the Training tab. The rule classifier and the centroid model remain in charge.
