. "$PSScriptRoot/common.ps1"
$directory = New-Item -ItemType Directory -Path ('./.work/ml-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')) -Force
$rows = @()
foreach ($split in 'train','validation','test') {
 $rows += @{ input='Meetings'; output='warm'; lang='es'; channel='Email'; service='professional'; split=$split }
 $rows += @{ input='Team training'; output='standard'; lang='en'; channel='Phone'; service='corporate'; split=$split }
}
[IO.File]::WriteAllText((Join-Path $directory.FullName 'dataset.json'),($rows | ConvertTo-Json),(New-Object Text.UTF8Encoding $false))
Invoke-Stack --profile training run --build --rm --no-deps -v "$($directory.FullName):/data" training
$model = Get-Content -LiteralPath (Join-Path $directory.FullName 'model.json') -Raw | ConvertFrom-Json
if ($model.test.n -ne 2) { throw 'Model smoke failed' }
Write-Output 'SYNTHETIC smoke complete. Repeated toy examples only.'
