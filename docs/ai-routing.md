# Provider routing

The default order is Gemini, Groq, optional Mistral, OpenRouter, local classifier, deterministic rules. AI_PROVIDER_PRIORITY controls order. The last safe fallback is mandatory. Optional endpoints use server-side keys. No raw posts, contact IDs, credentials, customer names or URLs are prompt inputs. Cloud generation is constrained to reproducing one of two locally prepared variants. This favors factual control over creative rewriting.

Configure *_API_KEY and *_MODEL only for a free-only project with no paid method or auto-upgrade. Explicitly name approved providers in CONFIRMED_FREE_PROVIDERS and keep AI_FREE_ONLY=true. A key alone has no effect. A false free-only flag disables cloud use. The application cannot determine whether an administrator later enables account billing. Recheck billing outside the application before enabling any provider. OpenRouter additionally requires :free and sets zero maximum prompt and completion price.

- [Gemini generateContent](https://ai.google.dev/api/generate-content) uses the model endpoint and x-goog-api-key. [Project quotas](https://ai.google.dev/gemini-api/docs/rate-limits) can change. Check the project console.
- [Groq chat completions](https://console.groq.com/docs/api-reference) uses a bearer key. [Rate-limit headers](https://console.groq.com/docs/rate-limits) may report daily request balance and token reset intervals.
- [OpenRouter](https://openrouter.ai/docs/api/reference/limits) can restrict free variants by account and model. [Free models](https://openrouter.ai/collections/free-models/) listed 20 per minute and 50 per day at review for the base free allocation. Do not assume capacity.

Set provider-specific RPM, RPD, TPM and TPD suffixes in .env.local. Local rolling limits are conservative ceilings. A provider must have token headroom. Response balances, retry and reset hints, actual tokens when supplied, status and latency are stored. Local rolling windows can differ from provider clocks. No automatic account balance, model catalog or billing sync is implemented. Usage cost records assume authorized free-only use. They are not invoice data.

The router takes a database lock for quota checks. HTTP errors including 403, 429 and missing models, timeouts, invalid JSON and unexpected wording move to the next option. A quota reset never sleeps the job. A slow endpoint can consume its 4.5-second request timeout. The local option selects tone only after deployment. The rules path needs neither network nor weights.
