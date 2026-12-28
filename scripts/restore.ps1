param([Parameter(Mandatory=$true)][string]$Dump,[switch]$ReplaceLive)
. "$PSScriptRoot/common.ps1"
$archive = Get-Item -LiteralPath $Dump
if ($archive.Name -ne 'full.dump' -or $archive.PSIsContainer) { throw 'Supply a trusted full.dump' }
$manifest = Join-Path $archive.Directory.FullName hashes.csv
if (!(Test-Path $manifest)) { throw 'Backup checksums missing' }
$expected = Import-Csv -LiteralPath $manifest | Where-Object { (Split-Path $_.Path -Leaf) -eq 'full.dump' }
if ((Get-FileHash -LiteralPath $archive.FullName).Hash -ne $expected.Hash) { throw 'Backup checksum mismatch' }
$container=Get-StackDatabaseContainer
$db = 'restore_' + (Get-Date -Format 'yyyyMMddHHmmssfff')
docker cp $archive.FullName "${container}:/tmp/restore.dump"
if ($LASTEXITCODE -ne 0) { throw 'Copy failed' }
if ($ReplaceLive) {
  # A new laptop's empty database has nothing to keep, and backup.ps1 cannot dump tables that do not exist.
  $tables = Invoke-Stack exec -T postgres psql -U etc -d etc -Atc "select count(*) from pg_tables where schemaname='public'"
  if ([int]$tables -gt 0) { & "$PSScriptRoot/backup.ps1" }
  Invoke-Stack stop worker web
  $db = 'etc'
} else {
 Invoke-Stack exec -T postgres createdb -U etc $db
}
$validated = $false
try {
 Invoke-Stack exec -T postgres pg_restore -U etc -d $db --clean --if-exists --no-owner --single-transaction /tmp/restore.dump
 Invoke-Stack exec -T postgres psql -U etc -d $db -v ON_ERROR_STOP=1 -c "DELETE FROM sessions; SELECT count(*) AS opportunities FROM opportunities; SELECT count(*) AS services FROM company_knowledge;"
 $validated = $true
 Write-Output "Restored $db"
} finally {
 Invoke-Stack exec -T postgres rm /tmp/restore.dump
 if ($ReplaceLive -and $validated) { Invoke-Stack up -d --wait }
}
