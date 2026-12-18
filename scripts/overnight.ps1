# Foreground helper for an explicitly requested session. An open terminal is unnecessary.
param([Parameter(Mandatory=$true)][DateTimeOffset]$Until)
$ErrorActionPreference = 'Stop'
if ($Until -le [DateTimeOffset]::Now) { throw 'Choose a future end time.' }
$workspace = Split-Path $PSScriptRoot
$folder = Join-Path $workspace '.work'
New-Item -ItemType Directory -Path $folder -Force | Out-Null
$statePath = Join-Path $folder 'overnight.json'
$history = Join-Path $folder 'overnight-health.jsonl'
$stopPath = Join-Path $folder 'end-overnight'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class EtcOvernightPower {
    [DllImport("kernel32.dll")] private static extern uint SetThreadExecutionState(uint state);
    [DllImport("kernel32.dll")] private static extern bool GetSystemPowerStatus(out Power info);
    [StructLayout(LayoutKind.Sequential)] private struct Power {
        public byte ac, flags, percent, saver;
        public uint remaining, full;
    }
    public static bool OnAC() { Power info; return GetSystemPowerStatus(out info) && info.ac == 1; }
    public static bool RequireSystem(bool hold) {
        // ES_CONTINUOUS, plus ES_SYSTEM_REQUIRED on mains. Do not request display or away mode.
        return SetThreadExecutionState(hold ? 0x80000001u : 0x80000000u) != 0;
    }
}
'@
$mutex = New-Object System.Threading.Mutex($false, 'Local\ETC-Overnight-Power')
if (!$mutex.WaitOne(0)) { $mutex.Dispose(); throw 'An overnight guard is already running.' }
$nextCheck = [DateTimeOffset]::MinValue
try {
  while ([DateTimeOffset]::Now -lt $Until -and !(Test-Path -LiteralPath $stopPath)) {
    $mains = [EtcOvernightPower]::OnAC()
    $ok = [EtcOvernightPower]::RequireSystem($mains)
    $sample = [ordered]@{
      at=[DateTimeOffset]::Now.ToString("o")
      until=$Until.ToString("o")
      pid=$PID
      onAC=$mains
      awakeRequest=($mains -and $ok)
    }
    if ([DateTimeOffset]::Now -ge $nextCheck) {
      try {
        $status = Invoke-RestMethod -Uri 'http://127.0.0.1:4317/api/dash' -MaximumRedirection 0 -TimeoutSec 6
        $sample.worker = $status.worker
        $sample.discovery = $status.discovery
        $sample.rolling = $status.last24.qualified
      } catch { $sample.worker = 'unreachable' }
      Add-Content -LiteralPath $history -Value ($sample | ConvertTo-Json -Compress) -Encoding UTF8
      $nextCheck = [DateTimeOffset]::Now.AddMinutes(5)
    }
    Set-Content -LiteralPath $statePath -Value ($sample | ConvertTo-Json -Compress) -Encoding UTF8
    $wait = [Math]::Min(20.0, ($Until - [DateTimeOffset]::Now).TotalSeconds)
    if ($wait -gt 0) { Start-Sleep -Milliseconds ([int]($wait * 1000)) }
  }
} finally {
  [void][EtcOvernightPower]::RequireSystem($false)
  $mutex.ReleaseMutex()
  $mutex.Dispose()
  Set-Content -LiteralPath $statePath -Value (@{ended=[DateTimeOffset]::Now.ToString('o'); awakeRequest=$false} | ConvertTo-Json -Compress) -Encoding UTF8
}
