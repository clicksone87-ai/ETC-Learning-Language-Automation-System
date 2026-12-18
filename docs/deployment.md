# Deployment and recovery

This build targets a Windows workstation and Linux containers under Docker Desktop with WSL2. Docker and Compose are the core runtime prerequisites. Node 24 and npm are for host tests. First boot needs access to the pinned container images and the npm registry. The installed rules-based workflow can run offline.

## Local deployment · 19 December 2026

The authorized upgrade through 021 completed with the existing PostgreSQL and scraper data volumes. The dashboard is on [loopback port 4317](http://localhost:4317). The worker uses the existing discovery schedule. Free discovery budgets remain active. Cloud writing and phrase ranking on this installation use provider-managed limits with offline writing fallback. Keep unconfirmed services off. The local SearXNG image now builds from the pinned upstream digest under searxng/Dockerfile. Rebuild this image when moving to a new machine. [Current configuration](lead-operations.md) includes the 250 target, evidence limits and outstanding credentials. Keep the old backup private. See [release checks](testing-report.md).

The worker opened Gmail Drafts read-only on 19 December. At 01:08 PKT the folder was empty. When rotating an app password, update the protected, ignored `.env.local` privately. With the worker idle, run `docker compose --env-file .env.local up -d --no-deps --no-build --wait worker`. Verify read-only access separately because the dashboard indicator only confirms configuration. A real draft requires a permitted email channel and human approval. The application never sends email.

### Overnight operation

On an explicit overnight request, the optional Windows helper accepts an end time with a UTC offset. For example, a session for the morning of 19 December 2026 uses `powershell.exe -NoProfile -File scripts/overnight.ps1 -Until 2026-12-19T12:00:00+05:00`. Supply a future date for a new session. On AC power it requests idle sleep prevention. It leaves the display, power plan, lid and manual shutdown controls alone. The [Windows API](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-setthreadexecutionstate) releases the request when the thread exits. The helper writes current state and occasional local health samples under .work. A file named .work/end-overnight ends only the helper. Docker continues independently. It cannot collect while the computer is off.

## Optional research library

The existing local application image supplies the library updater. After building the application, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/resources.ps1` to start the separate Compose project. It needs the current ETC image, Docker networking, loopback port 4318 and the ignored .work/catalogue directory. Keep only generated library snapshots there. On Docker Desktop the script creates that directory if missing. For an upgrade recreate the updater with the current image. The updater rotates public educational topics daily and stores check times and limited public metadata. Its state file also carries cooldowns across restarts.

Only the updater and RSSHub share the lookup network. Neither receives ETC settings, lead data, API credentials, cookies or mailbox access. The private delivery network has two read-only origins. Tinyproxy and a fixed 3proxy port mapping lead to one each. HAProxy checks both and uses the backup if the primary fails. Squid handles loopback GET and HEAD requests for the fixed catalogue paths. The cache lifetime is two minutes. These replicas share one host and one snapshot, so a laptop shutdown stops both. The worker never sends source traffic through this stack.

Check `docker compose -f resources/compose.yml ps` and [open the library](http://127.0.0.1:4318/). See the [verified source list](source-connectors.md). To stop only the library, use `docker compose -f resources/compose.yml stop`. The normal dashboard and database are independent.

## Start

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
.\scripts\diagnose.ps1
```

Setup creates a random 192-bit database password when missing. It preserves existing values. The default address is [localhost on port 4317](http://localhost:4317). There is no dashboard login; never publish the port beyond 127.0.0.1. Compose needs that file for both interpolation and runtime configuration. Do not print it in shared logs. Restart via start.ps1 after edits. For a new database use the generated hex password. A later database password rotation must also update the database role itself. Changing the environment alone will not change an initialized volume.

Equivalent commands after setup follow.

```powershell
docker compose --env-file .env.local up -d --build --wait
docker compose --env-file .env.local ps
docker compose --env-file .env.local logs --tail 50 web worker
docker compose --env-file .env.local stop
```

For host development only, add -f docker-compose.yml -f docker-compose.dev.yml before up. This exposes PostgreSQL at 127.0.0.1 port 55437 and watches TypeScript changes. Switch back to the standard Compose file before normal use. Vite builds the UI inside the image. The database service is private by default. Volumes survive a normal stop. Avoid removing volumes.

For an existing 010 pilot, obtain approval for a maintenance window and take a protected local backup before starting the new images. Startup applies migrations 011–020. The candidate adds evidence-age checks and usage accounting, separates explicit demand confirmation from service assignment and rechecks legacy contacts. Older approved messages remain in history. Recheck channel evidence before any use. Review discovery and cloud settings before rollout. Metered routes without explicit free-source confirmation remain unavailable. See [source controls](source-connectors.md). The mailbox indicator reflects worker configuration. Authentication requires a separate check.

The scheduler depends on a running workstation and Docker Desktop. Host sleep can interrupt collection even when container restart counters remain zero. After wake, check the worker heartbeat, successful run times and the largest gap reported by `node scripts/yield.ts`. Seven-day social and 14-day web limits now apply. Release 020 first ran on 19 December. Measure after at least 24 uninterrupted hours with `node scripts/yield.ts`. Check the longest gap before interpreting the result.

## Recovery

```powershell
.\scripts\backup.ps1
$dump = (Get-ChildItem backups/*/full.dump | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
.\scripts\restore.ps1 -Dump $dump
```

Backups stay local by default. On Windows, new backup directories grant access to the current account and SYSTEM. Each backup run has a unique identifier in the timestamped Windows directory and the temporary filenames. The script checks each archive with pg_restore --list before copying it and cleans up the container file even when the export fails. Protect older backups separately. Only a separately authorized backup.ps1 -Offsite invocation can upload to R2. The restore script checks the manifest and creates a new timestamped database inside the current PostgreSQL service. Inspect the reported counts and run a read-only comparison before using recovered data. The full dump is authoritative. Settings, training and registry subset exports are additional data files with dependencies on related tables. The configuration export includes knowledge, queries, schedules, source switches and rule versions. It excludes secrets. Store credentials separately in protected storage.

The optional -ReplaceLive switch creates a safety backup and stops web and worker before restoring into the active database in a transaction. Use only after explicit approval to replace data and verification of a trusted archive. This destructive path is not part of the smoke test. Close any additional database clients. Restores invalidate saved sessions. Account for current suppression and erasure requests before re-enabling discovery. Backups contain personal data and require separate access control, encryption, expiry and an off-device copy.

## Testing

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run build
node_modules\.bin\playwright.cmd install chromium --only-shell
.\scripts\test.ps1
.\scripts\browser-test.ps1
.\scripts\audit.ps1
.\scripts\model-smoke.ps1
```

The Compose test stack and browser script use temporary, isolated databases. The database checks require a database named etc_test. Do not point test scripts at the live volume. The browser baselines are for Windows Chromium. Invoke browser-test.ps1 -Update only after a deliberate visual change. The restart smoke uses the actual local stack and briefly interrupts it.

The optional training profile reads models/dataset.json and produces models/model.json locally. Training through the local API uses the same pure CPU classifier in the background worker with TRAINING_ENABLED=true. Live inference reads the registry and requires LOCAL_MODEL_ENABLED=true plus manual deployment. No GPU is required.

## Owner inputs

Use .env.local for [source credentials](source-connectors.md) and [provider settings](ai-routing.md). Restrict keys to the corresponding approved accounts. Never paste secrets in chat, configuration screenshots, issue reports or Git. Do not publish the stack on a LAN or public domain without replacing the local trust model.
