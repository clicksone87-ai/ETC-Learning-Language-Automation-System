. "$PSScriptRoot/common.ps1"
docker --version
docker compose version
wsl --status
Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM
Get-PSDrive C | Select-Object Free
Invoke-Stack ps
Invoke-Stack exec -T postgres pg_isready -U etc
Invoke-Stack exec -T web node -e "fetch('http://localhost:4317/health').then(r=>console.log(r.status))"
Invoke-Stack exec -T worker node src/check.ts
