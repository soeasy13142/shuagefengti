# 2026-08-23 深色对比度修复计划（fix: dark-contrast）

> 分支：`refactor/dual-theme-redesign`（基于 `master@203aef5`）。**不合并、不 push**，仅在本分支细粒度 commit。
> 背景：分支已引入双主题，但深色模式从未视觉验证（HANDOFF 明确为唯一未做 verify）。实测 WCAG 对比度，深色下存在真实可读性问题（下方 F1/F2）。

## 结论先行的关键表单审确认（D2 / X8）

下列值会**改写 design spec 已声明的深色值**，属于设计/数值决策，需用户确认后再改：

| 项 | 现值（spec） | 提案 | 实测对比度 | 说明 |
|---|---|---|---|---|
| 深色 `--wrong` | `#5200ff` 紫外 | `#ff7a6e` 珊瑚红 | 7.31 / 6.70 / 5.95（vs bg/surface/surface2） | 保留"错误"语义色相，贴近品牌珊瑚 CTA |
| 深色 `--ink-subtle` | `#62666d` | `#8f9298` | 5.96 / 4.85 | 略暗于 `--ink-mute`(#949494)，保住主次层次 |

## 修复项与细粒度 commit 划分

### F1. 深色 `--wrong` 对比度
- **改动**：`styles/tokens.wxss`（dark `--wrong`）、`utils/theme-tokens.js`（`DARK.wrong`）、`tests/utils/tokens.test.js`（`DARK.wrong` 断言）。
- **commit**: `fix(theme): 深色 --wrong 紫外改珊瑚红，修复答错标识对比度`

### F2. 深色 `--ink-subtle` 对比度
- **改动**：`styles/tokens.wxss`（dark `--ink-subtle`）、`utils/theme-tokens.js`（`DARK.inkSubtle`）、`tests/utils/tokens.test.js`（如补断言）。
- **commit**: `fix(theme): 深色 --ink-subtle 提亮，保证次要文字可读`

### F3. 深色 `.tag-*` 底色/文字色相错配
- **改动**：`app.wxss` 增加 `@media (prefers-color-scheme: dark)` 覆写 `.tag-green/.tag-red/.tag-gray/.tag-blue`，底色用与 token 色相一致的 rgba、文字用 token（`.tag-blue` 一并 token 化）。rgba 由现有 token 色派生，非新增品牌色。
- **commit**: `fix(theme): 深色 .tag-* 底色与文字色相匹配`

### F4. 装饰用 `--correct` 耦合 —— 复查后为**设计意图，不改代码**
- design spec 第 172 行明确"卡片顶部 `--correct`(薄荷)/`--accent`(珊瑚)/`--wrong` 的 5rpx 色条用于分类区分"，故复用语义色作装饰是**有意为之**。不做结构性改动，仅加注释说明。
- **commit**: `docs(theme): 注释说明 --correct/--wrong 兼具分类色条语义`

### F5. 首页 / 共享卡片残留字面值
- `pages/index/index.wxss`：可精确映射到现有 token 的字面值（`#6c6a64`→`var(--ink-mute)`、`#cc785c`→`var(--accent)`、`#141413`→`var(--ink)`）改 `var()`；无对应 token 的（`#8e8b82`/`#d0ccc0`/`#e8e0d2`/`rgba(204,120,92,.1)`）**不新增 token，留后续**（遵循"映射表外保留"纪律）。
- `styles/tools-shared.wxss`：`.tool-card` `border-radius: 24rpx` → `var(--radius-card)`（与 `.featured-card` 一致）。
- **commit**: `refactor(theme): 首页与共享卡片已定义字面值改用语义 token`

### F6. `theme-tokens.js` / `tokens.wxss` 深色 card-tint 一致性
- `DARK.cardTint = [`（"废弃"）与 `tokens.wxss` 深色硬编码 `--card-tint-*: #1c1c1c`（=`--surface`）概念不一致。统一为：tokens.wxss 显式声明深色 card-tint 回退 `--surface`，并同步测试注释（自动同步测试不需要特判逻辑改动，仅澄清）。
- **commit**: `refactor(theme): 统一 card-tint 深色回退语义`

### F7. 深色对比度回归校验
- 新增 `tests/utils/contrast.test.js`：对 `theme-tokens.js` 的深色关键配色（`--wrong`/`--correct`/`--ink`/`--ink-mute`/`--ink-subtle`/`--accent` vs `--bg`/`--surface`/`--surface-2`）计算 WCAG 对比度，断言小字 ≥4.5、辅助 ≥3。防止回归（现有 `tokens.test.js` 只验"值相等"，不验"可读"）。
- **commit**: `test: 新增深色 token 对比度回归测试`

### （F8. 备注，不改代码）
- 分支上混入 `wechatide-skill 0.3.9` 同步 commit（`3009ea4`）。不做 history 重写（用户未要求 rebase，且 X5 不 push）。建议后续独立分支承载，本次不处理。

## 验收
- `npm test` 全绿（含新增 `contrast.test.js`）。
- 深色关键配色对比度断言通过。
- 本分支细粒度 commit，**不合并、不 push**。

## 待确认项（D2）
1. 深色 `--wrong` 用 `#ff7a6e`？还是 `#ff8a80`（更高对比）或其它？
2. 深色 `--ink-subtle` 用 `#8f9298`？还是 `#9a9690`（更亮，略减层次）？
