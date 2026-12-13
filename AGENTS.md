# AGENTS.md

「刷个冯题」— 纯本地运行的原生微信小程序（WXML + WXSS + JS），包含 Markdown 刷题引擎与 25 个计算机科学交互式教学工具。无后端、无云开发、无第三方运行时依赖（`node_modules` 仅用于本地测试与 lint）。

> 本文件是面向所有 Coding Agent 的唯一权威规范。日常上下文以代码与 Git 历史为准，不再维护 `HANDOFF.md`。

## 常用命令

```bash
npm run check           # 完整门禁（ESLint + 全量单测 + 结构契约 + 25 工具烟雾），交付前必跑
npm test                # Jest 单元测试 + 小程序契约测试 + 25 工具统一烟雾测试
npm run test:coverage   # 输出 utils/ 覆盖率报告
npm run lint            # ESLint 静态检查（npm run lint:fix 自动修复）
```

## 目录与边界

- `pages/` — **仅放主包核心页**（首页、刷题全流程、错题本、驾驶舱、全部工具，共 10 页）
- `package-tools/` — **全部 CS 教学工具统一放此分包**（25 个工具，受微信 2MB 分包上限约束）
- `utils/` — 纯 JS 算法与业务引擎（CommonJS，不依赖微信 API，优先纯函数与不可变数据）；工具注册表单一真源为 `utils/tool-data.js`
- `components/` — 跨页公共组件
- `styles/` — 全局语义 Token（`styles/tokens.wxss`，JS 真源在 `utils/theme-tokens.js`）
- `tests/` — `tests/utils/`（纯逻辑单测）+ `tests/miniapp-contracts.test.js`（路由/分包/体积/require/WXML事件/定时器静态契约）+ `tests/pages/all-tools-smoke.test.js`（25 工具生命周期烟雾测试）
- `scripts/` — 本地辅助脚本（DevTools MCP），不进入小程序运行时

## 硬性工程规范

1. **纯本地与零运行时依赖**：核心功能与可视化均用原生 WXML/WXSS/JS 实现，不引入外部图表、图标、字体或 Markdown 库。
2. **双主题与导航栏兜底**：界面遵循浅色 Bento / 深色 Editorial 双主题；结构色使用 `styles/tokens.wxss` 的语义 CSS 变量，避免 `box-shadow`；每个页面均挂载 `behaviors: [require('../../utils/nav-theme').navThemeBehavior]`。
3. **生命周期与资源清理**：使用 `setTimeout`/`setInterval` 的页面须在 `onUnload`（组件在 `detached`）中清理句柄。
4. **代码风格**：使用 `const`/`let`（禁用 `var`），CommonJS 导出，私有方法加 `_` 前缀，不残留 `console.log`（允许 `console.warn`/`console.error`），遵循 `.prettierrc.json` 与 `eslint.config.js`。
5. **纯逻辑伴随测试**：新增或修改 `utils/` 逻辑须补齐对应 Jest 单元测试；改动完成以 `npm run check` 全绿为准。

## 代码审查

1. **机械项交给工具**：审查前先跑 `npm run check`，跳过 ESLint 与契约/烟雾测试已覆盖的问题。
2. **日常增量审 Diff**：直接基于 `git diff master` 审查本次改动，聚焦逻辑正确性、边界输入、高频 `setData` 性能与双主题适配。
3. **全量巡检按域并行**：需批量审查 25 个工具时，按 `utils/tool-data.js` 中的 5 个 `category`（`network` / `os` / `crypto` / `algo` / `compiler`）+ `pages/` 核心页拆为 6 组并行交给 SubAgent，专注算法数学正确性与交互体验。

## 协作与 Git 纪律

- **直接执行**：意图明确的 Bug 修复、重构、测试补充与常规代码修改直接实现并验证，无需逐项请示。
- **先沟通再动手**：涉及架构边界变更、视觉风格/配色大改、破坏性删除、或存在明显多方案权衡且意图不明时，先向用户确认；较大跨模块改动可先落简短方案到 `docs/plans/<YYYY-MM-DD-name>.md`。
- **Git 操作**：多文件改动从 `master` 开独立分支（`feature/`、`fix/`、`refactor/`、`chore/`），小步按逻辑提交（Conventional Commits）；仅在用户明确要求时执行 `git push`。

## 按需查阅文档（渐进披露）

仅在命中对应分支时读取，避免无关上下文开销：

- **新增页面/工具、改动刷题数据流或本地存储键** → [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **改动 UI 样式、颜色 Token 或深浅主题适配** → [`docs/DESIGN.md`](docs/DESIGN.md)
- **连接微信开发者工具、截图验收或排查模拟器日志** → [`docs/DEVTOOLS.md`](docs/DEVTOOLS.md)
