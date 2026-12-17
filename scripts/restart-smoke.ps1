. "$PSScriptRoot/common.ps1"
function Get-PersistenceMarker {
  Invoke-Stack exec -T postgres psql -At -U etc -d etc -c "SELECT md5(string_agg(name || applied::text, ',' ORDER BY name)), (SELECT count(*) FROM company_knowledge), (SELECT count(*) FROM discovery_queries) FROM migrations"
}
$before = Get-PersistenceMarker
Invoke-Stack stop worker web postgres
Invoke-Stack up -d --wait
$after = Get-PersistenceMarker
if (!$before -or $before -ne $after) { throw 'Migration or seed data changed' }
Write-Output "Persistence verified $after"
node --env-file=.env.local scripts/verify-local.ts
if ($LASTEXITCODE -ne 0) { throw 'Stack state check failed' }
