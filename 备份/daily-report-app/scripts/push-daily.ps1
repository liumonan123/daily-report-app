# Daily push script, scheduled for 08:30.
# The server may start at the same time as the task, so wait until it is ready.
$root = Resolve-Path "$PSScriptRoot\.."
$logPath = Join-Path $root 'server.log'
$dailyUrl = 'http://localhost:3456/api/push/daily'
$healthUrl = 'http://localhost:3456/api/daily-summary'

function Write-PushLog($message) {
    $time = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    Add-Content $logPath "[$time] $message"
}

function Test-DailyServer {
    try {
        Invoke-RestMethod -Uri $healthUrl -Method GET -TimeoutSec 3 | Out-Null
        return $true
    } catch {
        return $false
    }
}

try {
    if (-not (Test-DailyServer)) {
        Start-Process -FilePath 'D:\Soft\node.exe' -ArgumentList 'server.js' -WorkingDirectory $root -WindowStyle Hidden
    }

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        if (Test-DailyServer) {
            $ready = $true
            break
        }
        Start-Sleep -Seconds 2
    }

    if (-not $ready) {
        throw 'Daily report service was not ready after waiting 60 seconds'
    }

    $r = Invoke-RestMethod -Uri $dailyUrl -Method GET -TimeoutSec 30
    Write-PushLog "PUSH-DAILY: $($r | ConvertTo-Json -Compress -Depth 5)"
} catch {
    Write-PushLog "PUSH-DAILY ERROR: $($_.Exception.Message)"
    exit 1
}
