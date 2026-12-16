# 设计系统规范（双主题）

本项目启用跟随系统深浅色模式（`app.json` `"darkmode": true` + `theme.json`），采用**浅色暖奶油 Bento / 深色暖碳纸墨（Warm Charcoal）**双主题体系。

## 单一真源（禁止手工同步多份色表）

- **JS Token 真源**：`utils/theme-tokens.js`（`LIGHT` / `DARK`）
- **WXSS 变量层**：`styles/tokens.wxss`（由 `app.wxss` 全局引入）
- **微信原生窗口**：`theme.json`（`@navBg` / `@navText` / `@bg` / `@bgText`）
- **模拟器导航栏兜底**：`utils/nav-theme.js`（`app.js` 启动调用 `apply()`，各页面挂载 `behaviors: [require('../../utils/nav-theme').navThemeBehavior]`）
- **自动化回归保护**：`tests/utils/tokens.wxss.test.js`（校对 JS ↔ WXSS 同步）、`tests/utils/contrast.test.js`（校对深色模式 WCAG 对比度）、`tests/utils/nav-theme.test.js`

修改或新增颜色 Token 时，先改 `utils/theme-tokens.js`，再同步 `styles/tokens.wxss`，并跑 `npm test` 验证同步与对比度测试通过。

## 核心视觉约束

- **零阴影**：靠背景/卡片色块对比与 `1px solid var(--hairline)` 表达层次，避免 `box-shadow`。
- **结构色用语义 Token**：页面背景、卡片底色、分割线、正文字色、主次按钮一律用 `var(--bg)`、`var(--surface)`、`var(--surface-2)`、`var(--hairline)`、`var(--ink)`、`var(--ink-mute)`、`var(--ink-subtle)`、`var(--accent)`、`var(--correct)`、`var(--wrong)`。
- **分类色**：分类 chip 与色点使用 `--cat-accent-1..5` / `--cat-soft-1..5`；首页卡片背景使用 `--card-tint-1..6`（浅色为柔和慕斯彩，深色为 3.5% 极淡分类暖微染配合 `1rpx solid var(--hairline)` 暖描边，不再使用荧光顶彩条）。
- **按钮反色对比度**：深色模式主色 `--accent` 提亮至 `#dc8668` 并配深炭文字 `--on-accent: #161513`，保障 `onAccent / accent` 与 `onAccent / accentPress` 均达 WCAG AA（≥ 4.5:1）。
- **数据可视化画布色例外**：算法/协议可视化中的语义区分色（如 TCP 箭头状态、BST 节点高亮、柱状图比较态）允许使用显式色值，但需保证浅深双背景下的可读性。
- **字体栈**：在 `app.wxss` 中通过 `--font-sans`、`--font-serif`（Georgia 衬线标题）、`--font-mono` 定义，零外部字体文件加载。
- **纯 WXML/WXSS 可视化**：不引入第三方图表/图标库，保持主分包轻量。
