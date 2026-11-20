---
name: "日报与周报管理 · 玻璃风格演示"
description: "待用户确认的浅色玻璃材质预览，保留正式页面布局与功能。"
colors:
  primary: "#0865cc"
  primary-hover: "#0055b4"
  selected: "#175cae"
  workspace: "#f4f5f7"
  glass: "rgba(255, 255, 255, 0.56)"
  input: "rgba(255, 255, 255, 0.78)"
  text: "#22252b"
  text-secondary: "#535b68"
  text-tertiary: "#626c79"
  success: "#237547"
  warning: "#8b5c13"
  error: "#b7343e"
  error-soft: "#fce9ec"
typography:
  body:
    fontFamily: "Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
    letterSpacing: "0"
rounded:
  control: "8px"
  panel: "18px"
  navigation: "9999px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
  input:
    backgroundColor: "{colors.input}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
---

# Design System: 玻璃风格演示

## Overview

仅适用于本目录的待确认演示；尚未应用到正式程序。方向来自用户指定的 iOS/macOS 玻璃质感，
以冰白、轻透、细反光边缘和短促操作反馈服务高频工作录入。根目录 DESIGN.md 仍描述正式版。

## Colors

主操作使用蓝色，成功、处理中和错误分别使用绿、琥珀和红色。深色正文优先保证清晰度。
页面背景在浅冰蓝、薄荷和淡粉之间缓慢过渡颜色，但背景本身不播放动画。

## Typography

沿用原有字体栈、字号、字重、行距与文案；不通过视觉改造调整信息密度或标题大小。

## Layout

布局完全继承 css/style.css。六个页签、启动提醒、字段、控件位置、响应断点与滚动归属不变。
新样式集中在 css/glass.css；js/glass.js 仅定位现有导航的选中底片，不参与业务处理。

## Elevation & Depth

导航、主工作面与录入面板使用半透明白色、细亮边和柔和投影；背景模糊分别约为 24px、28px、22px。
输入区比面板更实，维持稳定阅读；按钮用细微高光和阴影表达按压层次。

## Shapes

保留现有形状：普通控件和主要卡片约 8px，外层工作面约 18px，顶部导航为胶囊。
不新增装饰性容器，也不通过边框改造改变控件尺寸。

## Components

主按钮使用从 #1878e4 到 #0865cc 的细微纵向渐变；次按钮使用半透明白。
控件颜色过渡 180ms、按压约 130ms；导航选中底片移动 280ms，页签透明度变化 160ms。
键盘焦点保留蓝色可见轮廓；错误输入在聚焦与失焦时均使用红边、浅红底和错误色外环。
减少动态效果模式取消按钮位移与导航移动；不新增声音或持续背景动画。
状态标签、统计表格、任务、设置、启动提醒和提示消息沿用同一套颜色与材质。

## Do's and Don'ts

- 保持六个页签的字段、文案、顺序、布局、功能和既有图标。
- 使用内存中的虚构数据；刷新重置，不转发正式 API，不发送微信消息。
- 正式桌面端采用此主题前，必须先获得用户对演示效果的确认。
- 不把本说明作为已经发布或已经获批的设计系统。
