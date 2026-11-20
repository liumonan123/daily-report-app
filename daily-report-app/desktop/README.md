# 桌面端

本目录包含 Electron 和独立的页面、本地服务、推送脚本，可单独维护及打包。

```powershell
cd C:\Users\JZFC\Documents\Report\daily-report-app\desktop
npm.cmd start
```

也可双击 `start.bat`。现有开发依赖已移入本目录。
在新电脑上安装依赖和打包：

```powershell
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
npm.cmd ci --registry=https://registry.npmmirror.com
npm.cmd run make -- --platform win32 --arch x64
```

- `electron/main.js`：桌面窗口和应用生命周期。
- `public/`：正式界面，仍使用整理前的样式和交互。
- `server.js`、`scripts/`：独立的服务及推送脚本。
- `forge.config.js`：打包配置，预览和测试资料不会进入安装包。
- `out/`：整理前已生成的程序、安装包及 ZIP。
- `outputs/electron-check/`：原有桌面验证脚本和结果。
- `preview/index.html`：待确认的玻璃风格演示，可直接在浏览器打开。
- `preview/verification/`：本次演示的截图和验证结果。
- `README.txt`：原版使用手册，路径以本目录为基准。

现有免安装程序：`out/日报与周报管理工具-win32-x64/DailyReport.exe`。
安装包：`out/make/squirrel.windows/x64/DailyReport-1.4.0-Setup.exe`。

默认数据目录仍为 `D:\ReportData`。网页服务已运行时，桌面端会复用同端口服务。
预览完全使用虚构的内存数据，刷新即重置。
用户确认预览之前，不把新风格应用到 `public/`，也不重新发布安装包。
