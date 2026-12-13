# 项目架构

「刷个冯题」是纯本地运行的原生微信小程序（WXML + WXSS + JS），无后端、无云开发、无第三方运行时依赖（`node_modules` 仅用于本地测试与 lint）。

## 目录与分包边界

| 目录 | 职责 | 约束 |
|---|---|---|
| `pages/` | 主包 10 个核心页（首页、刷题全流程、错题本、驾驶舱、全部工具） | 仅放刷题与导航核心页，不放教学工具 |
| `package-tools/` | 分包 25 个 CS 交互教学工具（网络/OS/密码学/算法/编译） | 所有教学工具统一放此处，受 2MB 分包上限约束 |
| `components/` | 5 个公共组件（`intro-modal` / `tool-help-panel` / `inline-collapse` / `quick-tip-bubble` / `loading-skeleton`） | 跨页复用 |
| `utils/` | 纯 JS 业务逻辑、算法引擎、注册表与存储封装 | 纯函数 + 不可变优先；主包共享 |
| `styles/` | 全局设计 Token（`tokens.wxss`）与工具共享样式（`tools-shared.wxss`） | 由 `app.wxss` 引入 |
| `tests/` | Jest 单测（`tests/utils/`）与页面契约/集成测试（`tests/pages/`） | 含 `tests/__mocks__/wx.js` 微信 API mock |
| `scripts/` | 静态审计门禁（`audit-miniapp.js`）、Review 分片（`review-shards.mjs`）、DevTools MCP（`devtools-mcp.mjs`） | 仅本地工具，不参与小程序运行时 |

**单一数据源**：
- 路由清单：`app.json`
- 工具元数据与分类：`utils/tool-data.js`（由 `utils/tool-registry.js` 暴露查询接口）
- 设计 Token：`utils/theme-tokens.js` → `styles/tokens.wxss` + `theme.json`

## 刷题主链路数据流

```text
选择 .md 文件 (quiz-list: wx.chooseMessageFile)
  → utils/markdown-parser.js 解析（纯正则，支持单选/多选/判断/填空/简答）
  → utils/storage.js 暂存 tempImportData（避开 URL 参数长度限制，读后即清）
  → import-preview 预览确认 → 写入 papers
  → quiz（练习 / 考试模式）→ 交卷生成 record 写入 records，错题写入 wrongQuestions
  → result / records / record-detail / wrong-questions / dashboard
```

## 本地存储键（`utils/storage.js`）

| Key | 内容 | 备注 |
|---|---|---|
| `papers` | 试卷数组（含 `questions`） | `deletePaper()` 级联清理关联 `records` 与 `wrongQuestions` |
| `records` | 答题记录数组 | `record-detail` 关联原试卷题目 |
| `wrongQuestions` | 错题数组（含 `mastered` 标记） | 用于错题本与驾驶舱弱项统计 |
| `tempImportData` | 临时导入试卷 | 跨页传参中转，读后即清 |

> 题目选项 `options` 存储为 `{ letter, text }` 对象数组（非字符串数组）。

## 新增 CS 教学工具的标准路径

1. 纯算法/状态逻辑放 `utils/<module>.js`，配套单测放 `tests/utils/<module>.test.js`。
2. 页面 4 文件放 `package-tools/<id>/<id>.{js,json,wxml,wxss}`，并引入 `navThemeBehavior`（`utils/nav-theme.js`）。
3. 在 `app.json` 的 `subPackages[0].pages` 与 `utils/tool-data.js` 注册路由和元数据。
4. 运行 `npm run check`（自动覆盖路由一致性、静态审计与 25+ 工具统一烟雾测试）。
