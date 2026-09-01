# Install scheduled tasks
schtasks /create /tn DailyReportPush /tr 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File C:\Users\JZFC\Documents\Report\daily-report-app\scripts\push-daily.ps1' /sc daily /st 08:30 /ru SYSTEM /rl HIGHEST /f
schtasks /create /tn WeeklyReportPush /tr 'curl.exe -s http://localhost:3456/api/push/weekly' /sc weekly /d MON /st 09:00 /rl HIGHEST /f

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Set-ScheduledTask -TaskName DailyReportPush -Settings $settings
Set-ScheduledTask -TaskName WeeklyReportPush -Settings $settings
