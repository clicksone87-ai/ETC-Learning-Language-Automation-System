. "$PSScriptRoot/common.ps1"
if (!(Test-Path .env.local)) { & "$PSScriptRoot/setup.ps1" }
Invoke-Stack up -d --build --wait
Invoke-Stack ps
$portLine = Get-Content .env.local | Where-Object { $_ -match '^PORT=' }
$portNumber = if ($portLine) { ($portLine -split '=')[1] } else { 4317 }
Write-Output "Open http://localhost:$portNumber"
