# Read-only ETC status report for the signed-in operator. Never changes discovery.
param([switch]$Notify)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$folder = Join-Path $root '.work'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$latest = Join-Path $folder 'ETC-leads.md'
$history = Join-Path $folder 'ETC-leads.csv'
$zone = [TimeZoneInfo]::FindSystemTimeZoneById('Pakistan Standard Time')
$time = [TimeZoneInfo]::ConvertTime([DateTimeOffset]::UtcNow,$zone).ToString('yyyy-MM-dd HH:mm:ss')
$previous = $null
if (Test-Path -LiteralPath $history) {
  $previous = Import-Csv -LiteralPath $history | Where-Object { $_.Open -match '^\d+$' } | Select-Object -Last 1
}
$row = [ordered]@{PKT=$time; Open=$null; New30m=$null; Qualified24h=$null; Target=$null;
  Confirmed24h=$null; Contactable24h=$null; Email=$null; WhatsApp=$null; Social=$null;
  Runs30m=$null; Failed30m=$null; Worker='Unknown'; Discovery='Unknown'; Notification='Not requested'}
$title = 'ETC - dashboard unavailable'
$line = 'No live counts. Check Docker Desktop and localhost:4317.'
$detail = 'Worker status unknown.'
try {
  $d = Invoke-RestMethod -Uri 'http://127.0.0.1:4317/api/dash' -TimeoutSec 8 -MaximumRedirection 0
  foreach ($v in @($d.totals.open,$d.last24.qualified,$d.target,$d.last24.confirmed,
                    $d.last24.contactable,$d.totals.email,$d.totals.whatsapp,$d.totals.dm)) {
    if ("$v" -notmatch '^\d+$') { throw 'Missing dashboard counts' }
  }
  $row.Open = [int]$d.totals.open
  $row.Qualified24h = [int]$d.last24.qualified
  $row.Target = [int]$d.target
  $row.Confirmed24h = [int]$d.last24.confirmed
  $row.Contactable24h = [int]$d.last24.contactable
  $row.Email = [int]$d.totals.email
  $row.WhatsApp = [int]$d.totals.whatsapp
  $row.Social = [int]$d.totals.dm
  $row.Worker = if ($d.worker -eq $true) { 'healthy' } else { 'unavailable' }
  $row.Discovery = if ($d.discovery -eq $true) { 'enabled' } else { 'inactive' }
  $title = "ETC - $($row.Open) open candidates"
  if ($previous) {
    $change = $row.Open - [int]$previous.Open
    $title += if ($change -gt 0) { " (+$change)" } elseif ($change -lt 0) { " ($change)" } else { ' (unchanged)' }
  }
  $line = "$($row.Qualified24h)/$($row.Target) machine-qualified in 24h, $($row.Contactable24h) contactable."
  $detail = "Worker $($row.Worker), discovery $($row.Discovery)."
  try {
    $sql = @'
begin read only;
set local statement_timeout='6s';
select (select count(*) from leads where qualified and not synthetic
        and created between now()-interval '30 minutes' and now()),
       count(*),count(failure)
from discovery_runs where not synthetic and created between now()-interval '30 minutes' and now();
rollback;
'@
    $docker = (Get-Command docker.exe -CommandType Application | Select-Object -First 1).Source
    $counts = & $docker compose --project-directory $root -f (Join-Path $root 'docker-compose.yml') --env-file (Join-Path $root '.env.local') exec -T postgres psql -XqtA -v ON_ERROR_STOP=1 -U etc -d etc -c $sql 2>$null
    if ($LASTEXITCODE -ne 0 -or "$counts" -notmatch '^(\d+)\|(\d+)\|(\d+)$') { throw 'Counts unavailable' }
    $row.New30m = [int]$Matches[1]
    $row.Runs30m = [int]$Matches[2]
    $row.Failed30m = [int]$Matches[3]
    $line = "$($row.New30m) new in 30 min. $line"
    $detail += " $($row.Runs30m) checks, $($row.Failed30m) failed."
  } catch { $detail += ' 30-minute counts unavailable.' }
} catch { $row.Worker = 'Unknown'; $row.Discovery = 'Unknown' }

function Save-EtcReport {
  $report = @('# ETC lead update', '', "$time PKT", '', "## $title", '', $line, '', $detail)
  if ($null -ne $row.Open) {
    $report += @('', "Reviewer-confirmed in 24 hours: $($row.Confirmed24h).",
      "Open with permission: $($row.Email) email, $($row.WhatsApp) WhatsApp, $($row.Social) social.",
      '', 'New means first discovered in the past 30 minutes and still qualified. The open count can also fall when older candidates expire or close.')
  }
  $report += @('', '[Open the ETC dashboard](http://127.0.0.1:4317/) | [Report history](ETC-leads.csv)')
  Set-Content -LiteralPath $latest -Value $report -Encoding UTF8
}
Save-EtcReport
if ($Notify) {
  try {
    $null = [Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]
    $null = [Windows.UI.Notifications.ToastNotification,Windows.UI.Notifications,ContentType=WindowsRuntime]
    $null = [Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom.XmlDocument,ContentType=WindowsRuntime]
    $app = (Get-StartApps | Where-Object { $_.AppID -like '*\WindowsPowerShell\v1.0\powershell.exe' } | Select-Object -First 1).AppID
    if (!$app) { throw 'No notifier' }
    $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
    $lines = @($title,$line,"$detail $($time.Substring(11,5)) PKT") | ForEach-Object { '<text>' + [Security.SecurityElement]::Escape($_) + '</text>' }
    $xml.LoadXml('<toast><visual><binding template="ToastGeneric">'+($lines -join '')+'</binding></visual><audio silent="true"/></toast>')
    $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
    $toast.Tag = 'ETCLeadReport'
    $toast.ExpirationTime = [DateTimeOffset]::Now.AddMinutes(31)
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).Show($toast)
    $row.Notification = 'Submitted'
  } catch { $row.Notification = 'Unavailable' }
}
[pscustomobject]$row | Export-Csv -Path $history -Append -NoTypeInformation -Encoding UTF8
[pscustomobject]$row | ConvertTo-Json -Compress
