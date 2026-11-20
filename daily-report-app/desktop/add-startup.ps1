# 添加日报管理服务器到开机自启
$serverPath = Join-Path $PSScriptRoot 'server.js'
$startupCommand = '"D:\Soft\node.exe" "' + $serverPath + '"'
reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Run /v DailyReportServer /t REG_SZ /d $startupCommand /f
Write-Host '已添加开机自启，下次登录时自动启动服务器'
