# 日报推送脚本（每日 8:30 自动运行）
# 服务刚启动时可能晚于计划任务几秒，先等待本地服务就绪再推送。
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
        throw '日报服务在等待 60 秒后仍未就绪'
    }

    $r = Invoke-RestMethod -Uri $dailyUrl -Method GET -TimeoutSec 30
    Write-PushLog "PUSH-DAILY: $($r | ConvertTo-Json -Compress -Depth 5)"
} catch {
    Write-PushLog "PUSH-DAILY ERROR: $($_.Exception.Message)"
    exit 1
}
