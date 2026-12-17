param([switch]$Update)
. "$PSScriptRoot/common.ps1"
$env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString('N')
$image = 'postgres:17-alpine@sha256:69bacad2d537e24ac7f3e54cf875c3f0c2e8a985a40db3f63d27ab777748cd67'
$container = docker run -d --rm --tmpfs /var/lib/postgresql/data -e POSTGRES_PASSWORD -e POSTGRES_DB=etc_test -p 127.0.0.1::5432 $image
if (!$container) { throw 'No browser test database' }
try {
 $endpoint = docker port $container 5432/tcp
 $env:DATABASE_URL = "postgres://postgres:$env:POSTGRES_PASSWORD@$endpoint/etc_test"
 for ($i=0; $i -lt 30; $i++) {
  docker exec $container pg_isready -h 127.0.0.1 -U postgres -d etc_test | Out-Null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 1
 }
 if ($Update) { node_modules\.bin\playwright.cmd test --update-snapshots } else { node_modules\.bin\playwright.cmd test }
 if ($LASTEXITCODE -ne 0) { throw 'Browser tests failed' }
} finally {
 docker stop $container | Out-Null
}
