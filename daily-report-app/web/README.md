# 网页端

本目录可单独复制、运行，不依赖 `desktop/`。

```powershell
cd C:\Users\JZFC\Documents\Report\daily-report-app\web
npm.cmd start
```

浏览器访问 `http://127.0.0.1:3456`，也可双击 `start.bat`。
本地服务只使用 Node.js 内置模块，无需安装 npm 依赖。

- `public/index.html`：六个业务页签及启动提醒。
- `public/css/style.css`：正式页面样式。
- `public/js/`：页面交互和设置。
- `server.js`：本地接口和数据读写。
- `scripts/`：日报、周报推送。
- `add-startup.ps1`、`install-tasks.ps1`：自启和任务注册脚本，按本目录定位文件。
- `archive/`：旧预览、截图、补丁。

默认数据目录为 `D:\ReportData`。正式样式未改动。
根目录原有开机启动入口仍转交本目录的服务运行。
