# 项目架构

「刷个冯题」是纯本地运行的原生微信小程序（WXML + WXSS + JS），无后端、无云开发、无第三方运行时依赖（`node_modules` 仅用于本地测试与 lint）。

## 目录与分包边界

| 目录 | 职责 | 约束 |
|---|---|---|
| `pages/` | 主包 2 个导航核心页（首页 `index`、全部工具 `tools-all`） | 仅放导航核心页，不放教学工具 |
| `package-tools/` | 分包 25 个 CS 交互教学工具（网络/OS/密码学/算法/编译） | 所有教学工具统一放此处，受 2MB 分包上限约束 |
| `components/` | 4 个公共组件（`intro-modal` / `tool-help-panel` / `inline-collapse` / `quick-tip-bubble`） | 跨页复用 |
| `utils/` | 纯 JS 算法引擎、工具注册表与主题工具 | 纯函数 + 不可变优先；主包共享 |
| `styles/` | 全局设计 Token（`tokens.wxss`）与工具共享样式（`tools-shared.wxss`） | 由 `app.wxss` 引入 |
| `tests/` | Jest 单测（`tests/utils/`）、结构契约测试（`tests/miniapp-contracts.test.js`）与页面烟雾测试（`tests/pages/`） | 含 `tests/__mocks__/wx.js` 微信 API mock |
| `scripts/` | 本地辅助脚本（`devtools-mcp.mjs`） | 仅本地工具，不参与小程序运行时 |

**单一数据源**：
- 路由清单：`app.json`
- 工具元数据与分类：`utils/tool-data.js`（由 `utils/tool-registry.js` 暴露查询接口）
- 设计 Token：`utils/theme-tokens.js` → `styles/tokens.wxss` + `theme.json`

## 本地存储偏好键

| Key | 内容 | 备注 |
|---|---|---|
| `cardDisplayMode` | 首页卡片展示模式（`simple` / `detail`） | 由 `pages/index` 读写 |
| `intro_v2_<toolId>` | 工具首次访问介绍弹窗已读标记 | 由 `pages/index`、`pages/tools-all` 及工具页读写 |
| `help_seen_*` / `tip_seen_*` | 各工具引导气泡或帮助面板已读标记 | 各工具页按需通过 `wx.getStorageSync` 读写 |

## 新增 CS 教学工具的标准路径

1. 纯算法/状态逻辑放 `utils/<module>.js`，配套单测放 `tests/utils/<module>.test.js`。
2. 页面 4 文件放 `package-tools/<id>/<id>.{js,json,wxml,wxss}`，并引入 `navThemeBehavior`（`utils/nav-theme.js`）。
3. 在 `app.json` 的 `subPackages[0].pages` 与 `utils/tool-data.js` 注册路由和元数据。
4. 运行 `npm run check`（自动覆盖路由一致性、静态审计与 25+ 工具统一烟雾测试）。
