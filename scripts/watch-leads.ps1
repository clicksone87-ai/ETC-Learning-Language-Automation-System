# User-session reporter. Rejoining a session keeps the original half-hour
# cadence, without replaying missed notifications or waking the computer.
param([Parameter(Mandatory=$true)][DateTimeOffset]$FirstReportAt)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$folder = Join-Path $root '.work'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$state = Join-Path $folder 'ETC-report-status.json'
$stop = Join-Path $folder 'end-lead-reports'
$scriptPath = Join-Path $PSScriptRoot 'lead-update.ps1'
$zone = [TimeZoneInfo]::FindSystemTimeZoneById('Pakistan Standard Time')
$lock = New-Object System.Threading.Mutex($false, 'Local\ETC-Lead-Reports')
try {
  try { $acquired = $lock.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $acquired = $true }
  if (!$acquired) { return }
  $next = $FirstReportAt
  $result = 'Scheduled'
  $last = $null
  while (!(Test-Path -LiteralPath $stop)) {
    $now = [DateTimeOffset]::UtcNow
    if ($next -le $now) {
      try {
        $report = & $scriptPath -Notify | ConvertFrom-Json
        $result = $report.Notification
      } catch { $result = 'Report failed' }
      $last = [TimeZoneInfo]::ConvertTime([DateTimeOffset]::UtcNow,$zone).ToString('o')
      $elapsed = ([DateTimeOffset]::UtcNow - $FirstReportAt).TotalMinutes
      $next = $FirstReportAt.AddMinutes(30 * (1 + [Math]::Floor($elapsed / 30)))
    }
    $status = [ordered]@{
      pid=$PID; result=$result; lastReport=$last; intervalMinutes=30
      nextReport=[TimeZoneInfo]::ConvertTime($next,$zone).ToString('o')
    }
    $status | ConvertTo-Json -Compress | Set-Content -LiteralPath $state -Encoding UTF8
    $delay = [Math]::Min(30.0, ($next - [DateTimeOffset]::UtcNow).TotalSeconds)
    if ($delay -gt 0) { Start-Sleep -Milliseconds ([int]($delay * 1000)) }
  }
} finally {
  if ($acquired) { $lock.ReleaseMutex() }
  $lock.Dispose()
}
