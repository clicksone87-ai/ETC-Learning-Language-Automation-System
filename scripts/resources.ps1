# Starts the local library from ETC's built application image.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot)
New-Item -ItemType Directory -Path ".work/catalogue" -Force | Out-Null
# Build the shared image before Compose starts the services that use it.
docker compose -f resources/compose.yml build cache
if ($LASTEXITCODE) { throw "Could not build the research library image" }
docker compose -f resources/compose.yml up -d --no-build
if ($LASTEXITCODE) { throw "Could not start the research library" }
for ($i=0; $i -lt 30; $i++) {
  try {
    $result = Invoke-WebRequest -Uri "http://127.0.0.1:4318/" -UseBasicParsing -TimeoutSec 4
    if ($result.StatusCode -eq 200 -and $result.Content.Contains("English learning resources")) {
      Write-Output "ETC research library available at http://127.0.0.1:4318/"
      return
    }
  } catch {
    # The writer creates the first snapshot and HAProxy checks both replicas.
  }
  Start-Sleep -Seconds 2
}
throw "Check the updater and both local catalogue replicas"
