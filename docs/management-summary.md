# Management review · Evolving the Conversation

The local prototype brings permitted English-learning requests into one review workspace. It separates evidence of demand, company service fit, permission to respond and message approval. A reviewer can trace a suggestion back to its source and see which rules contributed points.

The company’s [public positioning](https://www.evolvingtheconversation.com/) emphasizes confident English communication for Latin American professionals and corporate teams. Discovery can cover any market. The recommendation step prioritizes actual workplace needs such as meetings, interviews, presentations and team development. Unmatched demand stays available for review.

The initial operating mode uses authorized imports and offline drafting. It requires no cloud AI subscription. Four provider adapters sit behind quota controls. A small local classifier can select tone after training, evaluation and an owner deployment decision. It cannot generate new language independently.

## What is proven

The local application starts in Docker, stores records in PostgreSQL, supports reviewed draft creation and recovers through tested backup and restore procedures. Synthetic tests cover multilingual intent, source contracts, duplicates, approval, suppression, provider exhaustion and rollback. The UI was reviewed at desktop, tablet and phone widths.

## Pilot evidence

In the 24 hours ending at 10:50 PKT on 18 December 2026, the pilot recorded 1,197 accepted events and 1,014 unique records. Of 297 within the age rules, eight passed the revised classifier. Four matched a current service, of which two had publication dates. Seven of the eight also appeared among the 11 eligible stored qualifications. None of those seven had both a current service match and qualifying permission. Human confirmations were not measured. A gap of almost 14 hours coincided with workstation sleep. See [the measurement](benchmark-report.md) before making volume commitments.

On two independent synthetic samples, the final classifier found only 20 of 60 requests and raised two false alarms among 60 other posts. Keep a human reviewer involved and sample rejected posts to quantify missed requests.

The owner-approved local upgrade completed on 18 December. All five services are running. At 12:11 PKT the dashboard showed 15 open candidates, zero explicit confirmations and no permitted contacts. Older draft history is intact. The updated rules withhold inferred and invalid channels. At 12:47 PKT the worker confirmed access to Gmail Drafts. No email contacts or drafts were available. Local drafting is available and metered services remain off. See [project status](project-status.md).
