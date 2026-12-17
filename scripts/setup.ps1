$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
function New-LocalSecret {
  $bytes = New-Object byte[] 24
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $rng.Dispose()
  return [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
}
$target = Join-Path (Get-Location) '.env.local'
$config = Get-Content -Raw -LiteralPath '.env.example'
if (Test-Path -LiteralPath $target) { $config = Get-Content -Raw -LiteralPath $target }
foreach ($field in 'POSTGRES_PASSWORD','SEARXNG_SECRET') {
  if ($config -notmatch "(?m)^$field=") { $config += "`n$field=" }
  if ($config -match "(?m)^$field=\r?$") { $config = $config -replace "(?m)^$field=\r?$","$field=$(New-LocalSecret)" }
}
[IO.File]::WriteAllText($target,$config,(New-Object Text.UTF8Encoding $false))
Write-Output 'Local configuration ready.'
