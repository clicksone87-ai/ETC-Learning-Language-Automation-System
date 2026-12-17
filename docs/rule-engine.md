# Rule engine

The need category, service, audience context, channel, language and authorized conversation history determine the draft. Supported writing locales are English, Spanish, Portuguese and French. Unsupported languages stay in review. Classification has wider language coverage.

Email supports a subject, short and medium copy. Short channels use compact wording, with preparation notes for phone calls. A follow-up requires prior Contacted or Replied evidence. Team wording differs from individual wording. Versioned template blocks contain greetings, introductions, need descriptions, service translations, closing questions and optional detail. Source evidence informs the need. The writer does not quote a scraped post or guess a person's identity. A previous interaction changes follow-up wording only.

The API requires a qualified record, permitted channel and currently active verified offering. Rules produce two restricted alternatives. Validation limits length, rejects common placeholders and unsupported claims, and requires exact membership in the approved set. Owner-written edits and localized wording still require human fact checking. Template versions remain in PostgreSQL. Output is stored with provider and version. Manual corrections are stored separately.

Example test path uses SYNTHETIC evidence “I need English coaching for meetings at work”. Record a test permission reference and select Medium email. Review the resulting language, topic, CTA and service. Change permission to revoked and verify the previous draft cannot be approved.
