# Direct learner enquiries

## What it would take to reach 250 a day

On 19 December at 15:55 Pakistan time, five of 909 unique observations passed the candidate rules. Three matched a verified service. No qualifying record included an eligible contact. At that sample rate, finding 250 candidates would require about 45,450 unique observations daily. This calculation is an illustration. It does not predict future performance or how many people will authorize replies.

An alternative is to reach people at the point they ask for guidance. Prioritize the company's contact form and partners that accept requests from learners. If half of their unique enquiries qualify, 500 would be needed per day to reach 250. If one in four qualifies, 1,000 would be needed. Neither volume has been demonstrated. Measure actual daily requests, verified matches and permission separately.

## Suggested form

Use a short question in the learner's language and retain the answer exactly. Offer a choice of email or WhatsApp. Leave permission unchecked until the learner selects it. Keep requests to stop separate from this import and record them in ETC's suppression workflow.

|Language|Question|Optional permission|
|---|---|---|
|English|What would you like help with in English, and when do you need it?|ETC may reply to this request through the channel I chose.|
|Español|¿En qué necesitas ayuda con el inglés y para cuándo?|Autorizo a ETC a responder a esta solicitud por el medio que elegí.|
|Português do Brasil|Em que você precisa de ajuda com o inglês e para quando?|Autorizo a ETC a responder a este pedido pelo canal que escolhi.|
|Italiano|Per cosa ti serve aiuto con l’inglese ed entro quando?|Autorizzo ETC a rispondere a questa richiesta tramite il canale che ho scelto.|
|العربية|ما الذي تحتاج إلى مساعدة فيه لتعلّم الإنجليزية، ومتى تحتاج إليها؟|أوافق على أن تردّ ETC على طلبي عبر وسيلة التواصل التي اخترتها.|

Ask about a particular interview, presentation, work conversation or exam. Do not add a goal on someone's behalf. Exam interest alone does not establish that ETC offers that course. A weekly practice request can be considered for review without authorizing commercial outreach.

## Local import

The website remains separate from the local dashboard. The operator needs a genuine first-party export from the form owner. This workflow does not read inbox messages or expose the dashboard to the public internet.

Use the [blank UTF-8 CSV template](website-enquiries-template.csv). Include at most 200 rows per export and retain the original consent record with the form operator. Never commit an export.

|Field|Value|
|---|---|
|submission_id|Stable unique form response ID with letters, digits, underscores or hyphens|
|submitted_at|Original response timestamp in ISO 8601 with UTC or a numeric time zone offset|
|request|Learner's own request in the original language, without extra contact details|
|reply_channel|Email or WhatsApp, as selected by the learner|
|reply_to|One email address or a complete international WhatsApp number beginning with +|
|reply_consent|yes only for a recorded opt-in for this reply and channel|

Store the private export at `secrets/website-enquiries.csv`. In VS Code the owner can ask the agent to preview it. The operator runs `node scripts/enquiries.ts` for an offline count with no writes. After checking the source and consent, `node scripts/enquiries.ts --apply` submits eligible records to the existing local import action. Approval for import does not authorize sending.

The importer skips stale submissions, future dates, refusals, conflicts within the export, ambiguous contacts and unrecognized channels. It does not turn prior refusals into permission. Repeated IDs pass through the database duplicate checks. A preview count only measures rows eligible for import. ETC still applies qualification, service matching, suppression and draft approval. No live export has been supplied or imported as of 19 December 2026.
