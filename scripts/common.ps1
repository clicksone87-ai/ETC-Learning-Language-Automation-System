$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
# Host Node below 22.18 needs this flag to run .ts files; containers use Node 24.
if ((Get-Command node -ErrorAction SilentlyContinue) -and [version](node -p process.versions.node) -lt [version]'22.18') { $env:NODE_OPTIONS = '--experimental-strip-types' }
function Invoke-Stack {
  docker compose --env-file .env.local @args
  if ($LASTEXITCODE -ne 0) { throw 'Docker Compose command failed' }
}
function Get-StackDatabaseContainer {
  $container = Invoke-Stack ps -q postgres
  if (!$container) { throw 'Start the database first' }
  return $container
}
