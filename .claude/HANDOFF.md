# Session Handoff — 刷个冯题

**Status:** ACTIVE
**Working directory:** `/Users/charliepan/Downloads/my-miniapp`
**Updated:** 2026-07-22
**变更日志：**[`docs/changelog.md`](/Users/charliepan/Downloads/my-miniapp/docs/changelog.md)

---

## Goal

微信小程序学习工具箱 — 刷题引擎 + 计算机科学可视化工具集。
纯前端、纯本地存储、无后端、无第三方库。

---

## Done

- **刷题引擎闭环** — Markdown 导入、五题型（单选/多选/判断/填空/简答）、练习/考试模式、答题记录、错题本、历史统计
- **已上线 25 个工具**（`utils/tool-registry.js`），测试 173 suites / 2719 tests 全绿
- **首页精选改造** — 默认只展示 7 个精选工具（tcp-viz/nginx-gen/cpu-sched/deadlock/dh-viz/ds-viz/ast-builder），覆盖 5 个分类，保留分类标签和「查看全部」入口
- **设计系统** — Claude Design 暖奶油画布 · 零阴影
- **工程规范** — var→const/let 清零 · 纯函数 + 不可变 · TDD（173 suites / 2719 tests 全绿）

### 使用说明弹窗系统（分支：feature/usage-instructions）

10 个冷门/偏难工具已加上差异化使用说明，每种交互模式不同：

| 模式 | 组件 | 工具 |
|------|------|------|
| 底部抽屉面板 | `tool-help-panel`（已有） | deadlock（原有）、mem-paging（新增） |
| 分步引导弹窗 | `intro-modal`（已有） | rsa-calc、regex-dfa |
| 浮动问号气泡 | `quick-tip-bubble`（新建） | bplus-viz、disk-sched |
| 内联折叠面板 | `inline-collapse`（新建） | sha256-viz、ll1-parser |
| 场景内嵌标注 | 页面内嵌（定制） | dh-viz（Alice/Bob ⓘ 标注） |
| 侧边滑入面板 | 页面内嵌（定制） | aes-viz（右侧滑入面板） |
| 首次覆盖引导 | 页面内嵌（定制） | ip-fragment（首次访问弹窗） |

### 2026-07-23 intro-modal 重设计

- **问题**：intro-modal 字体过小（工具名 16rpx、正文 14rpx）、排版平铺无层次、信息区块堆叠难读。
- **改动**：纯 WXML+WXSS 重写，不改 JS，不涉及调用方修改。
  - 字号整体提升 1.5-2x：工具名 36rpx Georgia、正文/列表 26rpx、标题 22rpx、最小字号 20rpx
  - 引入卡片化布局：每块信息（核心价值/功能/前置知识/适合场景）渲染为独立 info-card，暖白底色 #faf9f5，左侧 4rpx #cc785c 色条
  - 头部区新增标签 chips：难度星级 + 工具 tags 以圆角 badge 展示
  - 头部区与底部按钮区不参与滚动
  - 无 emoji，纯排版语言区分区块
- **文件**：`components/intro-modal/intro-modal.wxml` + `intro-modal.wxss`
- **测试**：996 tests 全绿，IDE 编译无错
- **Spec**：`docs/superpowers/specs/2026-07-23-intro-modal-redesign.md`
- **Plan**：`docs/superpowers/plans/2026-07-23-intro-modal-redesign.md`

---

## Current State

| | |
|---|---|
| **Working** | 全部 25 个工具 + 刷题主链路。`npm test` 62 suites / 996 tests 全绿 |
| **Broken** | 无已知问题 |
| **Blocked** | 无 |
| **分支** | `feature/usage-instructions` — 差异化使用说明弹窗开发中，master 已同步首页精选改造 |
| **待上线** | 已全部上线。25/25 工具 `available: true` |
| **分包** | 10 个工具页已移入 `package-tools/` 分包，首包从 20 页降到 10 页 |
| **Storage** | 6 个页面已改为异步读取 + loading-skeleton 骨架屏 |
| **require** | 3 个可视化页面（ds-viz, deadlock, bplus-viz）改为动态 require |

---

## Key Decisions

| 维度 | 决策 |
|---|---|
| **设计** | Claude Design 暖奶油画布（`#faf9f5` / `#efe9de` / `#cc785c`），零阴影 |
| **架构** | 纯函数 + 不可变 · 纯 WXML/WXSS 可视化 · 无后端/无第三方库 |
| **测试** | Jest + TDD · 覆盖率 ≥ 80% |
| **调试** | wechat-devtools MCP 服务器（miniprogram-automator） |
| **Files** | 多文件小模块（200-400 行） · 按功能组织 |

---

- **新组件：inline-collapse** — 页面内联折叠面板，用于展开/收起说明内容。注册在 `app.json` usingComponents，已在 sha256-viz 和 ll1-parser 页面集成。

## Quick Start

```bash
cd /Users/charliepan/Downloads/my-miniapp
npm test                        # 跑全量测试
git status --short              # 检查未提交变更
```

### 新会话开场

1. 读本文（30 秒恢复上下文）
2. `npm test && git status --short`
3. 按需求读 `docs/handoff/` 对应专题
4. 大功能 → 先写 `docs/plans/` 等用户批准
5. 写代码 → 每步 commit → 跑测试 → 审查 → 更新 handoff

详情见 [CLAUDE.md](./CLAUDE.md) 完整开发流程。

---

### 2026-07-22 首页「全部」视图卡片响应模式切换

- **问题**：首页「全部」视图的 `featured-card` 模板完全忽略 `cardMode` 变量，点击简洁/详细切换胶囊按钮仅按钮样式变化，卡片内容无响应，体验反人类。
- **根因**：`featured-card` 未添加任何 `wx:if="{{cardMode === 'detail'}}"` 条件渲染，而「分类」视图的 `tool-card` 已正确响应。
- **修复**：在 `featured-card` 中按 `cardMode` 切换 tagline 截断/非截断版本，详细模式下额外显示 tags 和难度文字标签。新增 WXSS 类 `.fc-tagline-detail` / `.fc-meta-row` / `.fc-tags-inline` / `.fc-diff-label`。

---

## Next Step

按用户需求从 tool-registry 中选择下一工具上线（9 个待开发）。

---

## References

| 用途 | 位置 |
|---|---|
| **交接索引** | `PROJECT_HANDOFF.md`（根目录，精简索引） |
| **变更记录** | `docs/changelog.md` |
| **模块文档** | `docs/handoff/modules/<name>.md` |
| **设计规范** | `docs/DESIGN.md` |
| **决策记录** | `docs/handoff/decisions.md` |
| **架构文档** | `docs/handoff/architecture.md` |

### 2026-07-23 工具点击卡顿优化（分支：perf/tools-startup-optimization）

- **问题**：首页点击工具卡片后页面跳转有卡顿感，随工具数量增加愈发明显。
- **分析结果**：主瓶颈在目标页面 `onLoad` 中的重计算阻塞首次渲染，而非首页本身。
  - **DH-viz**：`findPrimitiveRoots(997)` 跑 925 次 modPow（~10,000 次算术运算），旧设备阻塞 ~10-50ms
  - **Regex→DFA**：`onLoad` 执行完整 Thompson 构造 + 子集构造 + 布局计算 + 20+ 字段 setData
  - 13 个主包页面 JS 共 ~146KB，子包工具首次导航有下载延迟
- **改动**：
  - **Task 1**：`utils/dh-core.js` 添加 `_rootCache` 模块级缓存，`findPrimitiveRoots` 结果复用。返回 `.slice()` 保持不可变风格。996 tests 全绿。
  - **Task 2**：`pages/regex-dfa/regex-dfa.js` 重计算从 `onLoad` 移到 `onReady`，首次构造不阻塞渲染。996 tests 全绿。
  - **Task 3**：`pages/index/index.js` 添加 `_navigateWithLoading` 导航加载动画（300ms 延迟显示，`complete` 回调关闭）。996 tests 全绿。
- **Task 5**：加载动画改为按工具复杂度条件触发。`tool-registry.js` 中 4 个复杂工具（ll1-parser、subnet-calc、nat-viz、deadlock）加 `hasSlowStartup: true` 标记，仅这些工具导航时显示 loading。其余 21 个轻量工具无加载动画。
- **Plan**：`docs/superpowers/plans/2026-07-23-startup-lag-fix.md`
- **分支**：`perf/tools-startup-optimization`（基于 master）

### 2026-07-22 新增 D9: Karpathy Guidelines 按需启用

- **新增** CLAUDE.md D9 规则 — 大型任务（specs/plans/superpowers 全流程/大型 code review）必须调用 `andrej-karpathy-skills:karpathy-guidelines`；日常琐碎修改禁止触发
- **背景**：安装了 karpathy-skills 插件，用户要求按任务粒度条件性启用
- **触发方式**：Claude 自行辨别任务大小，大型任务自动调用 Skill 加载；不确定时回退 D2 🔴 必问原则

### 2026-08-23 工具页 token 迁移（Task 7 of dual-theme redesign）

- **改动**：26 个暖色调工具页 `.wxss` 结构性硬编码色改用全局语义 token（`styles/tokens.wxss` 的 `--bg/surface/surface-2/hairline/ink/ink-mute/ink-subtle/accent/accent-press/on-accent/correct/wrong`），浅色默认 + 深色 `prefers-color-scheme: dark` 双主题。
- **范围纪律**：仅迁移页面结构色（底/卡片/按钮/文本/边框/语义），**数据可视化画布色保留**（节点/边/箭头/柱/图例/状态圆/hash 带/needs dark 面板）。`pages/index`、`pages/tools-all` 已由 Task 1-6 处理，跳过。
- **踩坑/约定**：
  - `#faf9f5` 需按上下文区分：页面底→`--bg`；卡片内嵌子面（输入框/chip/表/tab）→`--surface-2`；accent 上浅色文字→`--on-accent`；画布节点底→保留。
  - `#181715` 若为「刻意深色卡片」（nginx 预览代码块、sha256 hash 带）→保留，勿映射到 `--ink`（深色模式下会变浅，造成浅字浅底）。
  - **映射表外**的结构色（`#e6dfd8` hairline、`#f5f0e8`/`#f0ece2` 面板、`#c64545`/`#c0392b` 错误红、`#8a8580` 边框）未在本任务覆盖，留在后续。
  - 7 个 quiz 系列页（import-preview/quiz-list/quiz/record-detail/records/result/wrong-questions）用独立 antd 系调色板，未纳入本任务映射表，整体保留（仅迁移 `#07c160`/`#e64340` 会破坏深浅色一致性）；建议单独任务。
- **验证**：`npm test` 1034/1034 全绿。commit `8f1e5bc`（仅 26 个 `.wxss`）。
- **报告**：`.superpowers/sdd/task-7-report.md`

### 2026-08-23 双主题首页重构（分支：refactor/dual-theme-redesign）

- **目标**：引入跟随系统的双主题 — 浅色 = Bento（白卡/发丝线/分类慕斯彩/珊瑚 CTA），深色 = Editorial（近黑画布/等宽 UPPERCASE 标签/900 超重标题/顶彩条，珊瑚保留为主）。用户对旧「暖奶油画布」同色平铺评价偏丑，重构改善视觉节奏与主次。
- **范围**：首页 `pages/index` + 全局 token（**非** `refactor/dual-theme-redesign` 本分支，25 工具页结构性色由 `8f1e5bc` 单独处理）。文件 9 commits。
- **架构**：
  - `styles/tokens.wxss`（新建）：语义 CSS 变量，浅色默认 + `@media (prefers-color-scheme: dark)` 覆盖。`utils/theme-tokens.js`（新建）：同值 JS 单一真源 + 单测。
  - `app.json`：`darkmode: true` + `themeLocation: theme.json`；window 用 `@navBg/@navText/@bg/@bgText` 占位符。`theme.json`（新建）：light/dark 两分支。
  - `app.wxss`：`@import "styles/tokens.wxss"`；`.btn-*`/`.tag-*` 改用语义 token。
- **踩坑/约定**：
  - 微信 deep 主题用两套机制：系统组件（导航栏）走 `theme.json` `@`-变量；页面/卡片/文字走 WXSS 自定义变量 + `prefers-color-scheme`。
  - `styles/tools-shared.wxss`（首页单分类 + tools-all 共用）硬编码奶油卡需一并 token 化，否则深色下分类视图仍是旧暖卡。
  - **数据可视化画布色保留** — `tcp-viz` 一处箭头曾误改 `var(--accent)`，已还原（`e97431e`）。
  - Quiz 系列 7 页独立 antd 调色板，未纳入，留后续单独任务。
- **设计决策（用户确认）**：浅色卡片保持 **白卡 `--surface:#ffffff`**（Bento 方向，非 `#efe9de`，有意确认）；深色主强调保留珊瑚 `#cc785c`（薄荷/紫外仅语义色）；深色触发=跟随系统。
- **待办（followup backlog，2026-08-23 已部分落定）**：
  - ✅ `tokens.wxss` ⇄ `theme-tokens.js` 漂移测试（`tests/utils/tokens.wxss.test.js`，commit `b42a66a`）——4 断言，66 suites/1038 tests 全绿。
  - ✅ 残留暖发丝线 → `var(--hairline)`（22 页边框/分隔线，commit `9253bc2`）；纯填充用 `#e6dfd8` 的轨道/槽位 → `var(--surface-2)`（5 页，commit `...` 补全）。
  - ✅ quiz 系列 7 页结构性色 → 语义 token（commit `9f7fb27`）；`#06d6a0` 品牌绿作数据/状态色保留。
  - ⏳ 仍未做：`progress-fill`→`--accent`（tls-viz:191/dh-viz:458/sync-viz，属 stepper chrome，边界可留）；`.wxml` 里 `backgroundColor="#e6dfd8"`（slider/progress 内联属性）。
  - ⏳ 深色手动 DevTools 视觉确认（唯一 verify 步骤）。
- **验证**：`npm test` 65 suites / 1034 tests 全绿；浅色模式在微信开发者工具模拟器截图验证（Bento 白卡渲染正常）。**深色需手动在 DevTools 切浅深色确认**（CLI 无强制外观工具）。
- **分支状态**：`refactor/dual-theme-redesign` 已完成且最终全库审查 MERGE-READY（opus），**用户暂不合并**，分支保留。若合并，用 `git merge --no-ff refactor/dual-theme-redesign`（先 `npm test` + rebase -i master 整理）。
- **Spec/Plan**：`docs/superpowers/specs/2026-08-23-dual-theme-redesign.md` / `docs/superpowers/plans/2026-08-23-dual-theme-redesign.md`

### 2026-08-23 深色对比度修复（本分支 followup）

- **背景**：上轮审查实测深色 `--wrong #5200ff`（vs 深色表面 2.0-2.5:1）与 `--ink-subtle #62666d`（surface-2 2.62:1）不达 WCAG AA；深色从未视觉验证（唯一未做 verify）。用户让 subagent 出若干候选色 + 浏览器 mockup 对比后选定。
- **设计决策（用户选定，仅深色；浅色不变）**：深色 `--wrong` = `#ff7a6e` 珊瑚红（7.31/6.70/5.95）；深色 `--ink-subtle` = `#8f9298`（5.96/4.85）。
- **改动**（细粒度 commit，均在 `refactor/dual-theme-redesign`，未合并未 push）：
  - `3556d61` 深色 `--wrong` → `#ff7a6e`（tokens.wxss/theme-tokens.js/tokens.test.js）
  - `07bf5a5` 深色 `--ink-subtle` → `#8f9298`
  - `8e9623d` 深色 `.tag-*`/`.option-*` 底色与文字色匹配（app.wxss/records/record-detail）
  - `aee3709` 文档注释：`--correct/--wrong` 兼具分类色条语义（spec 有意设计）
  - `d4322b4` 首页/共享卡片已定义字面值改 `var()`；`.tool-card` 圆角 → `--radius-card`
  - `b2c8d55` 统一 card-tint 深色回退语义为单一真源
  - `92174e6` 新增 `tests/utils/contrast.test.js` 深色对比度回归（19 断言）
- **验证**：`npm test` 67 suites / 1057 tests 全绿。
- **新约定**：`--wrong`/`--ink-subtle` 深色取新值；改 token 需同步 `theme-tokens.js` 与 `tests/utils/contrast.test.js`。浅色语义色（`--correct #07c160` 等）用微信标准调色板，未纳入对比度断言。
- **待办**：深色建议手动 DevTools 截图确认一次（本次仅数值/测试保证）；`progress-fill`→`--accent`、`.wxml` 内联 `backgroundColor` 未做。
### 2026-08-23 深色导航栏 + 分类配色修复（本轮 followup）

- **触发**：用户在微信开发者工具切深色后发现"设计不对"。用 `miniprogram-automator`（自动化端口 9420）截图复核。
- **根因**：页面内容走 `prefers-color-scheme` 变深，但**原生导航栏** `theme.json` 的 `@navBg` 在模拟器不实时生效（`getSystemInfoSync().theme=dark` 也白）。`wx.setNavigationBarColor` 有效（顶层像素从白 215→深 25，且跨页保持）。
- **A. 导航栏深色**（commit `1bbe830`）：新增 `utils/nav-theme.js`（按 `getAppBaseInfo().theme` 调 `setNavigationBarColor`，深 #131313/白字、浅 #faf9f5/黑字；`navThemeBehavior` 每页 show 时 apply）；`app.js` 注册 `wx.onThemeChange` 实时切换；22 主包页 + 13 分包页加 `behaviors`。保留 theme.json 作真机主机制。
  - 约定：新增页面需同样挂 `navThemeBehavior`；`frontColor` 仅支持 #000/#fff。
- **B. 分类配色**（commit `87986df`）：新增 `--cat-accent-N`/`--cat-soft-N`（N=1..5，浅/深）到 `styles/tokens.wxss`+`utils/theme-tokens.js`+同步测试；`pages/index/index.wxss` 顶彩条 + 分类 chip 走 `--cat-accent-N`（复用 index.js 已用 `_tint`→`tint-N` 类，纯 CSS 不动 JS）。5 类各一强调色（暗色：薄荷/珊瑚/蓝/琥珀/紫），消除全卡薄荷+无分类区分。
- **C. 浅色 chip 对比度**（commit `2f9a7fd`）：浅色 5 分类 chip 实测 1.8-3.2:1 不达 AA，加深浅色 `--cat-accent-N`（#077a3e/#a2402a/#0a5fc0/#8f5f00/#5f3396，均 ≥4.5），深色不变。
- **验证**：`npm test` 68 suites / 1069 tests 全绿；miniprogram-automator 深色截图确认导航深色 + 分类色区分（`/tmp/dark-catcolors.png`）。
- **遗留**：深色 `操作系统` chip（珊瑚 #cc785c）小字对比 4.16:1（large-only，略低于 4.5，未强改品牌珊瑚）；浅色 chip 仅文字加深，`--cat-soft` 弱底保持不变。
