# Security review · local prototype

## Exposure

Compose publishes only the web port on IPv4 loopback. PostgreSQL normally has no published port. The development override adds a loopback-only PostgreSQL port. Web and worker run unprivileged with read-only roots, dropped capabilities and no Docker socket. The optional offline training container has no network. The shared HTTP worker still has outbound network access.

The application is single-owner. The dashboard login was removed at the owner's request on 16 December 2026. Anyone who can reach the port can read and change data. Protection rests on Compose binding the port to 127.0.0.1, the server accepting only localhost Host headers (blocking DNS rebinding), rejecting foreign Origin headers, and requiring JSON plus the custom X-ETC header on mutations (blocking cross-site form posts). Other local users and processes on the same computer are not kept out. Inbound is separately gated by token, environment and source permissions. API responses are marked no-store.

This is local HTTP. Do not expose the port publicly. No HTTPS termination, enterprise identity, multi-user authorization, MFA, session device management or distributed login throttling is included. Use TLS, secure cookies, a managed identity provider or a proper password hash, scoped roles and secret delivery before remote use. Review [OWASP authentication storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). The workstation owner, Docker administrators and processes with access to .env.local can obtain credentials. Web and worker share a local DB role. Compose scopes environment variables by service. Only the worker gets Gmail credentials. The scraper gets its own account settings and a read-only secrets mount. Separate least-privilege roles and encrypted local storage remain hardening items.

## Untrusted data

- SQL uses positional parameters. Sorting selects a fixed application expression. The migration directory is application-owned.
- Vue renders evidence as escaped text. There is no HTML interpretation of posts, uploaded markup, provider output or templates. The API validates URL schemes, strips common search tracking parameters, rejects URL authentication and never downloads manually entered URLs. Opening a stored source still leaves the application. Review its destination first.
- Network fetches use HTTPS, fixed provider routes or owner-configured endpoints. RSS hosts require an explicit allowlist. The HTTP client checks resolved public IPv4 addresses, pins the selected address during the request, rejects redirects and enforces time and response bounds. DTDs and entity declarations are rejected. See [OWASP SSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html). Do not accept endpoint settings from posts. Add independent egress policy in a shared deployment.
- CSV data is decoded as bounded text. No uploaded filename becomes a write path. The browser renders data, with no formulas or macros executed. Never open untrusted CSV directly in office software.
- Model input excludes untrusted raw evidence. Only approved candidate messages reach providers. Out-of-set wording is discarded. Templates and reviewer corrections require trusted human review.
- Application logs record operation identifiers, short status codes and job failures. Do not enable request-body or credential logging. Restrict PostgreSQL logs and Docker inspect access. Audit references are not intended as free-form personal notes.

## Supply chain

Exact npm versions, package-lock integrity, digest-pinned main base images and ignored dependency lifecycle scripts constrain builds. npm audit is an advisory lookup and cannot guarantee safety. No full base-image CVE inventory or penetration test was performed. Test-only Python probes use an explicitly checked local image ID, source checksums, no network, read-only mounts and one inspected function per container. No rejected repository code ships in the app. Review licenses before distribution. Do not commit .work, .env.local, test reports with payloads, backups or weights.

## Residual risks

Very short identical posts may belong to different people. Automated identity merges should never be used as permission to contact another person. Misconfigured paid provider accounts, token expiry, undocumented platform changes, overbroad administrator access and backups outside normal retention all require owner controls. A deployment with multiple people or live customer data needs a jurisdiction-specific privacy review and production security review.

## Continuation review · 17 December

Independent privacy and verification reviewers identified profile-based permission, suppression variants, synthetic contamination, reader URL leakage and duplicate job risks. Migrations 011–013 and application checks address the reviewed paths. Edited approvals govern IMAP saves. Revocation or expiry blocks new use. Legacy scraper dependencies are isolated, but third-party code retains access to its required accounts.

Local scanning compared non-placeholder credential values and common token patterns against branch, tag and remote-tracking history and project files. No matching credentials were found. A configuration label in the Gmail password field explained a match in the public template. The ZIP is ignored and absent from the index and commit history. A pre-existing private Codex capture tree contains the untracked ZIP. No internal refs were rewritten. The scan cannot detect all past secrets or off-machine copies.

## Contact and cost review · 18 December 2026

Independent reviewers found that a bare WhatsApp number could reach a suppressed destination. Other checks exposed equivalent social links, paths rewritten by browsers, and partial email matches. Migrations 015–017 and the application reject the covered aliases and malformed recipients. The upgrade rehearsal kept prior records and blocked invalid channels. The tests cover old fingerprints after retention, false positives and permission revocation. They cannot establish who owns a profile, identify every alias or retract an earlier external copy.

Migration 014 and the provider ledger retain reserved attempts through draft rollback. Concurrency tests cover one remaining request, delayed account balances and shared search and reading limits. Vendor account caps, overage settings and third-party charges require independent confirmation. The local deployment now runs these controls at 018. After the upgrade, the worker verified read-only Gmail access. The local configuration file now restricts Windows access to the executing account and SYSTEM. The owner confirmed free-only search, reader and writing accounts. The worker rechecks the plan and balance before each Apify run. Other subscriptions still depend on the owner's account settings. Cloud writing uses restricted template choices. The operator verified these runtime settings without logging their credentials.

Windows backups created by scripts/backup.ps1 now restrict the new directory to the executing user and SYSTEM before copying the first dump. The pre-upgrade and post-upgrade backups passed archive inventory, SHA-256 and access checks. The revised helper also isolates concurrent dumps and removes temporary files after export errors. Only disposable synthetic archives were used for overlap and failure exercises. This is access control only. Existing backups keep their earlier permissions, local administrators retain elevated access and encryption at rest was not verified. No offsite copy was made.
