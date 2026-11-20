# Install scheduled tasks
$dailyScript = Join-Path $PSScriptRoot 'scripts\push-daily.ps1'
schtasks /create /tn DailyReportPush /tr "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dailyScript`"" /sc daily /st 08:30 /ru SYSTEM /rl HIGHEST /f
schtasks /create /tn WeeklyReportPush /tr 'curl.exe -s http://localhost:3456/api/push/weekly' /sc weekly /d MON /st 09:00 /rl HIGHEST /f

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Set-ScheduledTask -TaskName DailyReportPush -Settings $settings
Set-ScheduledTask -TaskName WeeklyReportPush -Settings $settings
