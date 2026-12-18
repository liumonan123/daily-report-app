---
name: "日报与周报管理"
description: "以安静、可靠的 Soft UI 工作台承载记录、复盘与周期报告。"
colors:
  primary: "#2f6f4f"
  primary-hover: "#25593f"
  workspace-bg: "#f7f8f5"
  workspace-secondary: "#eef1ea"
  card-glass: "rgba(255, 255, 255, 0.88)"
  input-surface: "#fbfcf9"
  soft-surface: "#edf3ed"
  soft-surface-light: "#f5f8f4"
  soft-surface-deep: "#dce9df"
  text-primary: "#20251f"
  text-secondary: "#5f685e"
  text-tertiary: "#8c958b"
  danger: "#ff3b30"
typography:
  display: "700 52px/1.08 Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
  headline: "700 28px/1.25 Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
  title: "600 18px/1.4 Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
  body: "400 16px/1.5 Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
  label: "500 14px/1.4 Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Segoe UI, system-ui, sans-serif"
rounded:
  control: "8px"
  card: "12px"
  panel: "18px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "22px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 20px"
  button-secondary:
    backgroundColor: "{colors.soft-surface-light}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 20px"
  input:
    backgroundColor: "{colors.soft-surface-light}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  card-soft:
    backgroundColor: "{colors.soft-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.control}"
    padding: "18px 20px"
  navigation-active:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "8px 18px"
---

# Design System: 日报与周报管理

## Overview

**Creative North Star: “安静的工作台账”**

界面是一张长期使用的个人工作台账，而不是展示型产品页面。视觉应当克制、可靠、专注、温和，并通过轻微触感帮助使用者判断层级和可操作性。Soft UI 是必须保留的产品识别：它服务于记录、复盘和检索，不应演变为夸张的新拟态装饰。

### Key Characteristics

- **工作优先：** 首屏直接进入记录、统计或设置，不使用营销式首屏和功能宣言。
- **安静耐看：** 大面积低对比中性色承载信息，松绿只负责关键动作和状态。
- **轻微触感：** 控件通过克制的凸起、内凹和按压反馈表达操作层级。
- **密度适中：** 面向 PC 的重复操作保持紧凑，但字段、表格和时间轴仍可快速扫描。
- **连续工作流：** 填写、问题记录、文档复盘、日报和周报属于同一条工作闭环。

## Colors

### Primary

- **沉静松绿 / `#2f6f4f`：** 主操作、当前导航、选中态、关键进度和时间轴起始色。
- **沉静松绿 Hover / `#25593f`：** 主操作悬停及较深的强调状态。
- **松绿弱底 / `rgba(47, 111, 79, 0.10)`：** 选中行、轻量状态和焦点背景。

### Neutral Surfaces

- **工作区底色 / `#f7f8f5`：** 页面主背景。
- **次级工作区 / `#eef1ea`：** 分区背景和较弱的结构层。
- **雾纸灰绿 / `#edf3ed`：** Soft UI 卡片和主要内容容器。
- **浅雾纸 / `#f5f8f4`：** 输入框、次级按钮和卡片内部控件。
- **深雾纸 / `#dce9df`：** 汇总行、选中块和局部结构强调。
- **玻璃白 / `rgba(255, 255, 255, 0.88)`：** 主面板和需要与工作区分离的浮层；透明度和模糊必须克制。

### Text And Status

- **主要文字 / `#20251f`：** 标题、正文和关键数据。
- **次要文字 / `#5f685e`：** 标签、说明和次级信息。
- **弱化文字 / `#8c958b`：** 占位、时间戳和辅助信息。
- **危险 / `#ff3b30`：** 删除、失败和不可逆警告；不得作为装饰色。

### Functional Accents

时间轴可按时段使用 `#2f6f4f`、`#356cb8`、`#a56a2a`、`#7259a7`、`#4e8e8b`。这些颜色只用于区分记录，不扩展为页面主色。

**The 松绿稀缺 Rule：** 沉静松绿只用于主要动作、当前状态、选中反馈和关键指标；同一视区不应出现多个竞争性的绿色高亮。

**The Quiet Field Rule：** 中性表面必须占据视觉面积的绝大部分，让内容和操作自然浮现，而不是依赖高饱和色建立层级。

## Typography

默认字体栈为 `Microsoft YaHei UI`, `Microsoft YaHei`, `PingFang SC`, `Segoe UI`, `system-ui`, `sans-serif`，优先保证 Windows PC 上的中文清晰度和稳定性。

- **Display：** 52px / 1.08 / 700，仅用于桌面左侧的环境性大字；不承担核心信息。
- **Headline：** 28px / 1.25 / 700，用于页面级标题。
- **Title：** 18px / 1.4 / 600，用于模块标题和卡片标题。
- **Body：** 16px / 1.5 / 400，用于表单、正文和主要数据说明。
- **Label：** 14px / 1.4 / 500，用于导航、字段标签和紧凑控制。
- **Table Header：** 13px / 1.4 / 600；数字列使用等宽数字特性以便比较。

字号不随视口宽度缩放。紧凑面板中的标题保持克制，避免使用接近宣传页的超大字号。

## Layout

### Desktop Structure

PC 是当前唯一必须支持的设备。桌面结构由顶部导航、左侧上下文区和右侧主工作面板组成；主面板是功能主体，左侧大字只提供轻量空间识别。

- 主工作面板桌面边距：上 `92px`、右 `28px`、下 `28px`、左 `292px`。
- 主面板内边距：`22px`；主要区块间距：`18px`。
- 日报填写双栏：主编辑区 `minmax(560px, 2.55fr)`，辅助区 `minmax(260px, .8fr)`。
- 编辑区内部：`194px` 控制栏加弹性书写区；书写区默认双列。
- 卡片常用内边距：`18px 20px`；控件垂直间距优先使用 `8px`、`12px`、`18px`。

### Responsive And Scroll Ownership

- **1600px 及以上：** 允许扩大主面板可用宽度，但不放大字体。
- **1241px 及以下：** 日报填写转为单列；编辑器高度限制在 `calc(100dvh - 242px)`，最小 `420px`、最大 `740px`，内部负责滚动。
- **1024px 及以下：** 隐藏左侧环境性大字，主面板左右边距收至 `20px`。
- **768px 及以下：** 书写区转为单列，主面板改为自然高度并交还页面滚动。
- **400px 及以下：** 控件保持可点击尺寸，标签换行而不是缩小字体。

任何优化必须保持日报填写、日报统计和设置页面的基本布局及功能位置，不通过重排破坏已形成的操作记忆。

## Elevation & Depth

层次化但克制，深度用于区分操作层级，不作为装饰。

- **主面板：** `0 26px 80px rgba(40, 55, 36, 0.12)`，配合白色半透明表面和最多 `22px` 的背景模糊。
- **Soft Raised：** `10px 10px 24px rgba(76, 101, 84, 0.15), -9px -9px 22px rgba(255, 255, 255, 0.76), inset 0 1px 0 rgba(255, 255, 255, 0.72)`。
- **Soft Control：** `4px 4px 10px rgba(76, 101, 84, 0.13), -4px -4px 10px rgba(255, 255, 255, 0.76), inset 0 1px 0 rgba(255, 255, 255, 0.66)`。
- **Soft Inset：** `inset 3px 3px 7px rgba(76, 101, 84, 0.11), inset -3px -3px 7px rgba(255, 255, 255, 0.78)`。
- **悬浮信息：** `0 10px 24px rgba(0, 0, 0, 0.20)`，仅用于时间轴提示等短暂浮层。

**The Structural Depth Rule：** 只有主面板、可操作控件、输入区域和临时浮层可以获得深度；同层级容器不得通过叠加阴影制造卡片套卡片。

## Shapes

- **8px：** 按钮、输入框、任务项和绝大多数 Soft UI 卡片，是默认形状。
- **12px：** 独立模块或需要更强分组感的中型容器。
- **18px：** 页面主工作面板，不能下放到普通卡片。
- **9999px：** 分段导航、状态点和真正的胶囊控件；普通文本按钮不使用胶囊形。

边框使用低对比绿色中性色：结构边框约 `rgba(33, 42, 32, 0.10)`，输入和 Soft UI 边框约 `rgba(47, 111, 79, 0.12)`。形状应稳定，不因加载、悬停或标签变化改变尺寸。

## Components

### Buttons

主按钮使用沉静松绿、白色文字、8px 圆角和 Soft Control 阴影。次按钮使用浅雾纸表面、深色文字和同级圆角。悬停可轻微上移并加深，按下应回到表面形成短促触感。状态过渡统一为 `180ms cubic-bezier(0.2, 0.8, 0.2, 1)`。

### Cards And Sections

顶层功能区可使用雾纸灰绿与 Soft Raised 阴影。页面区段本身保持无框，不把每个小分组都变成独立卡片，也不在卡片内部再次放置装饰性卡片。

### Inputs

输入框使用浅雾纸表面、Soft Inset 阴影、8px 圆角和 `8px 12px` 内边距。聚焦时使用松绿边框及约 3px 的弱绿色焦点环；错误状态必须同时提供文字，不只依赖红色。

### Navigation

顶部导航是一个低对比的胶囊分段控件，当前项使用沉静松绿。导航标签保持 14px / 500。新增交互遵循 180ms 状态过渡；现有整页签淡入属于遗留实现细节，不应继续扩展为更长或更花哨的动画。

### Timeline

时间轴是日报记录的标志性组件。纵轴按真实时间比例映射，记录块用时段色区分。悬停提示展示时间、关联模块、进度和工作内容，使用白色表面、8px 圆角、当前时段色左边框和短促淡入。

### Tables

表格以扫描效率为先：正文约 15px，表头 13px / 600，数字右对齐并使用等宽数字。容器可使用轻微内凹效果；行悬停只提供弱绿色背景，总计行使用深雾纸表面。

### Task And Progress Controls

任务项使用浅雾纸表面、8px 圆角、`12px 14px` 内边距和轻微凸起。进度条、滑块和选中态使用沉静松绿；交互反馈应明确，但不产生弹跳、发光或长距离位移。

**The Restrained Touch Rule：** 每个可操作元素都应在悬停、聚焦和按下时给出明确但短促的反馈；反馈以颜色、1px 级位移和阴影变化为主，不以装饰动画吸引注意。

## Do's and Don'ts

### Do

- 保留 Soft UI，将它作为“安静的工作台账”的长期视觉识别。
- 让记录工作内容、时长、问题和关联复盘文档成为页面中最清晰的主路径。
- 使用中性表面和稀缺松绿建立层级，让长期使用保持舒适。
- 保持日报填写、日报统计和设置页面的基本布局、字段、统计口径与操作习惯。
- 为键盘焦点、错误、空状态、加载和推送结果提供明确反馈。
- 优先优化 PC 上的录入效率、扫描效率和跨页面连续性。

### Don't

- 不做营销页式首屏、夸张标题、卖点卡片阵列或展示型构图。
- 不过度卡片化，不创建卡片套卡片，也不让每段内容都悬浮。
- 不使用强烈玻璃效果、重度透明叠层或依赖背景模糊制造质感。
- 不加入花哨动效、弹跳、发光、持续漂浮或长时间页面转场。
- 不让 Soft UI 降低文字、边界、焦点或禁用状态的可辨识度。
- 不为视觉重构改变现有数据、接口、日报字段、统计口径、任务关联或推送流程。
