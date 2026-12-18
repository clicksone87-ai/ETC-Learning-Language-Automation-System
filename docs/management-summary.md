# Management review · Evolving the Conversation

The local prototype brings permitted English-learning requests into one review workspace. It separates evidence of demand, company service fit, permission to respond and message approval. A reviewer can trace a suggestion back to its source and see which rules contributed points.

The company’s [public positioning](https://www.evolvingtheconversation.com/) emphasizes confident English communication for Latin American professionals and corporate teams. Discovery can cover any market. The recommendation step prioritizes actual workplace needs such as meetings, interviews, presentations and team development. Unmatched demand stays available for review.

The initial operating mode uses authorized imports and offline drafting. It requires no cloud AI subscription. Four provider adapters sit behind quota controls. A small local classifier can select tone after training, evaluation and an owner deployment decision. It cannot generate new language independently.

## What is proven

The local application starts in Docker, stores records in PostgreSQL, supports reviewed draft creation and recovers through tested backup and restore procedures. Synthetic tests cover multilingual intent, source contracts, duplicates, approval, suppression, provider exhaustion and rollback. The UI was reviewed at desktop, tablet and phone widths.

## Wider search at 14:38 PKT

The active limits are seven days for social posts and up to 14 days for other web evidence. Forty search and draft languages include Spanish, Brazilian Portuguese, Italian and Arabic. An expanded exam search covers requests for coaching and practice. Thirteen stored records were eligible at cutover, three more due to the age change. No reviewer confirmations or permitted contacts were available. The new target is 250 first-seen, eligible requests per day. See the [measured results](benchmark-report.md).

## Snapshot at 13:33 PKT

The new daily goal is 250. Within 24 hours the application stored 568 unique observations. Ten candidates remain eligible under their stored decisions. Replaying the latest rules gave six matches. No current contacts have verified permission and none of the ten has a known country. Search and writing cover 24 languages with gaps in detection. See [the current operating report](lead-operations.md) for the provider checks and access needed. At 13:55 PKT the owner-confirmed free search and writing accounts were enabled with local caps. By 14:11 all three Apify actors had successful history, including a new X request. SearXNG recovered. Sixteen searches since activation yielded no additional qualified requests.

## Earlier pilot evidence

In the 24 hours ending at 10:50 PKT on 18 December 2026, the pilot recorded 1,197 accepted events and 1,014 unique records. Of 297 within the age rules, eight passed the revised classifier. Four matched a current service, of which two had publication dates. Seven of the eight also appeared among the 11 eligible stored qualifications. None of those seven had both a current service match and qualifying permission. Human confirmations were not measured. A gap of almost 14 hours coincided with workstation sleep. See [the measurement](benchmark-report.md) before making volume commitments.

On two independent synthetic samples, the earlier classifier found only 20 of 60 requests and raised two false alarms among 60 other posts. Keep a human reviewer involved and sample rejected posts to quantify missed requests.

The owner-approved local upgrade completed on 18 December. All five services are running. At 12:11 PKT the dashboard showed 15 open candidates, zero explicit confirmations and no permitted contacts. Older draft history is intact. The updated rules withhold inferred and invalid channels. At 12:47 PKT the worker confirmed access to Gmail Drafts. No email contacts or drafts were available. Local drafting is available and metered services remain off. See [project status](project-status.md).
