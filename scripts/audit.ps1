$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$matrix = Get-Content docs/repository-evaluation.md -Raw -Encoding UTF8
foreach ($group in 'user-provided','assistant-researched','codex-discovered') {
 $links = Select-String -Path "docs/$group-repositories.md" -Pattern '^\|(https://github.com/[^|]+)\|'
 $expected = @{'user-provided'=31;'assistant-researched'=20;'codex-discovered'=25}
 if ($links.Count -ne $expected[$group]) { throw "Missing entries in $group" }
 foreach ($line in $links) {
   if (!$matrix.Contains($line.Line) -or $line.Line -notmatch '\|(INTEGRATED_AND_TESTED|ADAPTER_IMPLEMENTED_NOT_LIVE_AUTHORIZED|EVALUATED_REFERENCE_ONLY|REJECTED_LICENSE|REJECTED_UNMAINTAINED|REJECTED_SECURITY|REJECTED_PLATFORM_COMPATIBILITY|BLOCKED_CREDENTIALS)\|$') { throw 'Missing disposition' }
 }
 Write-Output "$group $($links.Count)"
}
$matchesRuntime = Select-String -Path package*.json,src/*.ts,web/*.vue,ml/*,docker-compose*.yml,Dockerfile -Pattern 'ollama'
if ($matchesRuntime) { throw 'Excluded runtime detected' }
git check-ignore .env.local
if ($LASTEXITCODE -ne 0) { throw 'Configuration is not ignored' }
$tracked = git ls-files -- .env.local .env backups
if ($tracked) { throw 'Tracked secrets or backups' }
npm.cmd audit --audit-level=moderate
if ($LASTEXITCODE -ne 0) { throw 'Review dependency scan' }
