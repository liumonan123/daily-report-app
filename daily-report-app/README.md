# 日报与周报管理工具

工作区已按运行端整理。正式页面的布局、功能、样式和数据格式保持不变。

| 目录 | 内容 | 启动方式 |
| --- | --- | --- |
| `web/` | 网页端完整源码、本地服务、推送脚本 | 在该目录执行 `npm.cmd start`，或打开 `start.bat` |
| `desktop/` | 桌面端完整源码、Electron、依赖、打包配置及现有安装包 | 在该目录执行 `npm.cmd start`，或打开 `start.bat` |
| `desktop/preview/` | 独立的 macOS 玻璃风格演示，包含全部六个页签 | 用浏览器打开 `index.html` |
| `desktop/out/` | 整理前已生成的桌面程序、安装包和 ZIP | 见 `desktop/README.md` |
| `desktop/outputs/` | 桌面验证脚本、截图和结果 | 开发验证资料 |
| `web/archive/` | 旧网页预览、截图和补丁 | 历史参考资料 |
| `docs/` | 整理清单、校验结果和历史交付记录 | 项目文档 |

`web/public/` 和 `desktop/public/` 各有一份完整 HTML、CSS、JavaScript；
两端也各有独立的 `server.js` 和推送脚本，没有相互引用。
以后修改其中一端不会自动改变另一端。

根目录仅保留一个 `server.js` 兼容入口，因为现有 Windows 开机自启项仍使用该路径。
它转交 `web/server.js` 启动服务，不包含业务代码。
`.git`、`.codegraph`、`.codex`、`.agents`、`.impeccable` 属于开发工具元数据，保留原位。

两端默认继续使用 `D:\ReportData`，且都使用 `3456` 端口。
在同一台电脑上，它们仍会访问同一份既有数据。
测试可通过 `DATA_DIR` 指定独立数据目录；整理过程不迁移正式数据。

演示页面使用内存中的虚构记录。添加、编辑、删除和推送操作只作用于演示数据，
刷新页面恢复示例。它不会连接正式服务、读取真实密钥或发送微信消息。
演示风格尚未应用到正式网页端、桌面端或现有安装包。

源文件校验清单：`docs/reorganization-manifest.json`。
本次范围和验证记录：`docs/workspace-split.md`。

Git 分支约定：`master` 保存网页端及目录整理文档；`codex/desktop`
在该提交的基础上保存 `desktop/` 源码和独立演示页，因此桌面分支包含两个端的目录。
依赖、构建产物、运行日志和测试截图不提交，新电脑需按对应目录的说明安装依赖。
