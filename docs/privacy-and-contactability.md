# Permission and suppression

A qualified record is a reviewed or scored learning request. A contactable record has at least one affirmative channel-specific permission with evidence and no active suppression on that reference. The flags are independent. Drafting additionally requires both, an active verified match, supported language and a permitted channel.

Never treat a public post, an email in a signature or a contactable company as consent to bulk outreach. Do not import unrelated profile details, contact books or sensitive traits. Use an approved public reply path, volunteered business reference or authorized inbound conversation relevant to the original request. Record why that exact channel may be used. Check business policy and applicable rules before manual communication. No automated delivery is implemented.

## Channel checks

Only contacts in an original non-search request fall under the existing public-request policy. Inferred profiles, legacy grants and search snippets require specific channel evidence. Enriched text cannot grant permission. Confirm that any volunteered reference belongs to the requester. Draft creation, approval, IMAP save, retries and manual logging check eligibility. Already exported mailbox copies remain under owner control. A stable Message-ID lets retries check for an existing copy.

### Manual platform replies

A reply on the original post is a separate channel from a direct message. The server checks the supplied link against the stored request URL and rejects indirect search links, messaging destinations and recognized profiles. The operator must verify the invitation, service fit, age and platform context. The dashboard clears unsubmitted evidence when the recipient changes. A changed profile cannot receive an earlier pending evidence submission. Migration 022 also checks the original URL and blocked or withdrawn sibling channels on each use of a platform reply. Email, WhatsApp and profile grants are separate. Approved thread text can be copied for manual posting. ETC does not submit the reply.

## Lifecycle

1. Preserve the original statement and necessary citation. Supply explicit country evidence or leave the country blank. Language identification never assigns nationality.
2. Check the source, date, translation, duplicate evidence, score breakdown and service. Use **Confirm learner request** to record a positive judgment on an open qualified request. It grants no permission and approves no draft. Repeated confirmation keeps the original timestamp. Marking a false positive clears it. General requests may qualify as demand without any eligible service. Review the match and, if appropriate, approve it manually.
3. Record only the permitted contact reference. Permission evidence is retained with the channel. Editing a reference or revoking it invalidates pending and approved drafts on that channel. Email grants require one valid address. Malformed legacy channels stay in storage and are ineligible for use.
4. Review and correct drafts. The original and decision remain available. Log only actual completed contacts. Synthetic records belong only in etc_test. They cannot open real channels or save Gmail drafts. Test-only toggles simulate history.
5. Not interested and Suppressed revoke permissions and add contact-reference fingerprints to a suppression list. Suppressed records cannot be reopened through the workflow. A shared reference also blocks other records. Suppression checks original and normalized fingerprints. It covers a bare international phone number and its plus-prefixed form, Instagram and ig.me, Reddit user and u paths, X and Twitter, and t.me and telegram.me. These checks only block use. They never transfer a grant to a second profile. Check other account aliases manually.
6. An hourly maintenance job removes closed records older than the configured retention threshold, initially 90 days from record creation. Active records require manual review and deletion. The dashboard performs a soft removal. The separate API delete action can delete a cluster and linked raw evidence, conversations and example rows. Suppression fingerprints remain so that imported references can be blocked. Aggregate run and audit history remains.

Raw evidence and authorized contact references are personal data. Suppression hashes can also be sensitive. History, inactive datasets, model artifacts, restored databases and backups require independent retention and erasure controls. Deleting a reviewed example cannot erase its past effect on a trained model. Review deployment, rebuild eligible datasets and retrain or roll back as appropriate. No legal compliance claim is made.
