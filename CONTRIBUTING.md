# 贡献指南 / Contributing Guide

感谢关注 **刷个冯题（ShuageFengti · CS Visual Lab）**！本项目致力于用零运行时依赖的原生微信小程序架构，把计算机科学核心算法与协议做成可单步推演、可测试验证的交互式可视化引擎。

---

## 本地环境搭建

```bash
git clone https://github.com/soeasy13142/shuagefengti.git
cd shuagefengti
npm install
npm run check   # 完整质量门禁：ESLint + 单元测试 + 结构契约 + 25 工具烟雾
```

在微信开发者工具中导入项目根目录即可预览。

> **外部贡献者 AppID 提示**：`project.config.json` 中默认保留作者发布用的 `appid`。克隆后如遇开发权限提示，在微信开发者工具「详情 → 基本信息 → AppID」中点击「测试号」即可无权限本地调试（提交 PR 时请勿覆盖 `project.config.json` 中的原始 `appid`）。

---

## 核心工程规范

提交流程与代码风格需满足以下刚性约束（绝大部分已由 `npm run check` 自动化把关）：

1. **纯本地与零运行时依赖**：所有交互与可视化使用原生 WXML/WXSS/JS，禁止在小程序运行时引入第三方图表、图标或字体库（`node_modules` 仅限开发态测试与 lint）。
2. **算法引擎与视图层解耦**：
   - 纯算法、状态机、协议推导逻辑统一放入 `utils/`（CommonJS，不依赖 `wx.*` API，优先纯函数与不可变数据）。
   - 所有新增或修改的 `utils/` 逻辑必须在 `tests/utils/` 补齐对应 Jest 单元测试。
3. **双主题设计系统与单一真源**：
   - 修改颜色 Token 先改 `utils/theme-tokens.js`，再同步 `styles/tokens.wxss` 与 `theme.json`，确保 `tokens.wxss.test.js` 与 `contrast.test.js`（WCAG AA ≥ 4.5:1）全部通过。
   - 遵循**零阴影**与语义 CSS 变量原则，详见 [docs/DESIGN.md](docs/DESIGN.md)。
   - 每个页面须挂载 `behaviors: [require('../../utils/nav-theme').navThemeBehavior]`。
4. **生命周期与分包体积**：
   - 所有 CS 教学工具统一放在 `package-tools/` 分包（受微信 2 MB 上限约束，契约测试硬性卡控 1.9 MB）。
   - 使用 `setTimeout` / `setInterval` 的页面必须在 `onUnload`（组件在 `detached`）中清理句柄。
5. **代码风格**：使用 `const` / `let`（禁用 `var`），私有方法加 `_` 前缀，不残留 `console.log`（允许 `console.warn` / `console.error`）。完整细则见 [AGENTS.md](AGENTS.md)。

---

## 新增第 26 个 CS 交互引擎的标准路径

1. **编写纯 JS 引擎**：在 `utils/<engine>.js` 实现无副作用的算法与步骤生成逻辑，并在 `tests/utils/<engine>.test.js` 覆盖正常路径与边界输入。
2. **实现页面 4 文件**：在 `package-tools/<id>/` 下创建 `<id>.{js,json,wxml,wxss}`，挂载 `navThemeBehavior`，并在双主题（浅色/深色）下核对视觉对比度与布局溢出。
3. **登记单一数据源**：
   - 在 `app.json` 的 `subPackages[0].pages` 中注册页面路由。
   - 在 `utils/tool-data.js` 中补全工具元数据（分类、标签、首次介绍文案等）。
4. **运行全量门禁**：执行 `npm run check`，静态结构契约测试与统一烟雾测试会自动纳入新工具进行全生命周期校验。

---

## 分支与提交规范

- 从 `master` 切出独立分支，命名建议 `feat/<name>`、`fix/<name>`、`refactor/<name>`、`docs/<name>`。
- 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)（例如 `feat(compiler): add LR(0) automaton visualizer`、`fix(os): clamp RR quantum slider bounds`）。
- 发起 PR 前确保 `npm run check` 全绿，并按 `.github/PULL_REQUEST_TEMPLATE.md` 勾选验证项。
