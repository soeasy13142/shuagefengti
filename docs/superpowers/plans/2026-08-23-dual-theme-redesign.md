# 双主题首页重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为「刷个冯题」引入跟随系统的双主题：浅色 = Bento（白卡/发丝线/慕斯彩/珊瑚 CTA），深色 = Editorial（近黑/等宽 UPPERCASE/900 超重/顶彩条，珊瑚保留为主）；首页（`pages/index`）采用完整新设计，全部页面通过全局 token 继承新配色/字体/圆角。

**Architecture:** 新建 `styles/tokens.wxss` 定义一套语义 CSS 变量（`--bg`/`--surface`/`--hairline`/`--ink`/`--accent`/`--correct`/`--wrong` 等），浅色为默认、深色包在 `@media (prefers-color-scheme: dark)`。`app.json` 开 `darkmode: true` + `themeLocation`，新建 `theme.json` 处理系统组件（导航栏）的深色。首页 `index.wxss` 与全局 `app.wxss` 由硬编码色改为引用语义变量；其余 35 个工具页 wxss 仅把结构性硬编码色（背景/卡片/文字/主操作）替换为语义变量，不重排布局、不改 WXML。

**Tech Stack:** 微信小程序原生（WXML/WXSS/JS）、CSS 变量、`@media (prefers-color-scheme: dark)`、`theme.json`、Jest（`npm test`）、wechatide-skill（`simulator_screenshot` 深/浅色验证）。

## Global Constraints

- 基础库 `2.25.4`（≥ 2.11.0，darkmode 可用）——已在 `project.config.json` 锁定，不改。
- 代码风格：`const` / `let`，禁 `var`；顶层常量 `UPPER_SNAKE_CASE`；异步 async-await；所有 catch 显式处理。
- 设计风格（本项目 CLAUDE.md）：浅色底 `#faf9f5`、主 CTA `#cc785c`（Active `#a9583e`）、标题 Georgia 衬线 400、零阴影（浅色靠发丝线 - 色块分层）。
- 每步必须 `git commit`（D1a）；每批改动后 `npm test` 不得破坏现有测试（D5 / X7）。
- 不改 WXML 结构；`index.js` 不改（无样式逻辑）。
- 深色触发 = 跟随系统；深色主强调 = 珊瑚 `#cc785c` 保留，薄荷 `#3cffd0`（正确/活跃）+ 紫外 `#5200ff`（次要强调）仅作语义色。
- 深色下 `--card-tint-*`（分类慕斯彩）弃用，分类卡统一 `--surface`，靠顶彩条 + 等宽标签区分。
- 工具页迁移只处理**结构性色**（bg / card / ink / accent / correct / wrong）；数据可视化图元的固有色（节点、连线、图例色）保留不动。

---

### Task 1: 全局语义 token 层（`styles/tokens.wxss`）

**Files:**
- Create: `styles/tokens.wxss`
- Modify: `app.wxss`（在 `page` 里 `@import` 并注册变量，下个 task 做；本 task 只建文件）
- Test: `tests/utils/tokens.test.js`

**Interfaces:**
- Consumes: 无（独立模块）
- Produces: 一组在 `page` 选择器上定义的 CSS 变量，供全项目 `var(--x)` 引用。浅色为默认，深色由 `@media (prefers-color-scheme: dark)` 覆盖。变量清单（tokens 层向后端别的文件暴露的唯一契约）：
  `--bg` `--surface` `--surface-2` `--hairline` `--ink` `--ink-mute` `--ink-subtle` `--accent` `--accent-press` `--on-accent` `--correct` `--wrong` `--card-tint-1` `--card-tint-2` `--card-tint-3` `--card-tint-4` `--card-tint-5` `--card-tint-6` `--radius-card` `--radius-btn` `--radius-pill`。

- [ ] **Step 1: 写失败单测（token 值契约）**

组件 `page` 的变量是在 WXSS 运行时注入的，Jest 无法直接断言 `:root` CSS 变量。为使纯逻辑可测，把两套 token 值抽到一个可导出的 JS 常量对象，再由 `tokens.wxss` 用 `var()` 引用同一来源（或靠一份 `tokens.js` 作为单一真源）。本 task 采用：新建 `utils/theme-tokens.js` 导出 `LIGHT`/`DARK` 两套对象，`tokens.wxss` 用它生成（通过构建或手动对应）。单测只测 `theme-tokens.js`。

先建失败测试 `tests/utils/tokens.test.js`：

```js
const { LIGHT, DARK } = require('../../utils/theme-tokens');

describe('theme tokens', () => {
  test('LIGHT 提供全部语义变量', () => {
    ['bg','surface','hairline','ink','inkMute','inkSubtle','accent','accentPress','onAccent','correct','wrong']
      .forEach(k => expect(LIGHT[k]).toBeDefined());
  });
  test('LIGHT 浅色关键值', () => {
    expect(LIGHT.bg).toBe('#faf9f5');
    expect(LIGHT.accent).toBe('#cc785c');
    expect(LIGHT.accentPress).toBe('#a9583e');
    expect(LIGHT.ink).toBe('#141413');
  });
  test('DARK 深色关键值', () => {
    expect(DARK.bg).toBe('#131313');
    expect(DARK.accent).toBe('#cc785c');      // 珊瑚保留
    expect(DARK.correct).toBe('#3cffd0');     // 薄荷
    expect(DARK.wrong).toBe('#5200ff');       // 紫外
  });
  test('LIGHT 与 DARK 底/文字视觉对立', () => {
    expect(LIGHT.bg).not.toBe(DARK.bg);
    expect(LIGHT.ink).not.toBe(DARK.ink);
  });
});
```

- [ ] **Step 2: 运行测试确认失败（文件不存在）**

Run: `npx jest tests/utils/tokens.test.js`
Expected: 失败（`Cannot find module '../../utils/theme-tokens'`）

- [ ] **Step 3: 实现 `utils/theme-tokens.js`（单一真源）**

```js
// 设计 token 单一真源：浅色 Bento / 深色 Editorial
// 据此生成 styles/tokens.wxss 的 CSS 变量；新增/修改值只改这里。

const LIGHT = {
  bg: '#faf9f5',      // 暖奶油画布
  surface: '#ffffff', // 白卡
  surface2: '#faf9f5',
  hairline: '#e8e6e1',
  ink: '#141413',
  inkMute: '#6c6a64',
  inkSubtle: '#9a9690',
  accent: '#cc785c',  // 珊瑚 CTA
  accentPress: '#a9583e',
  onAccent: '#ffffff',
  correct: '#07c160',
  wrong: '#e64340',
  cardTint: ['#fdf3ec', '#f4f4f7', '#eef4f0', '#f5f1f8', '#fbf1ec', '#eef6f7'],
  radiusCard: '16rpx',
  radiusBtn: '12rpx',
  radiusPill: '9999rpx',
};

const DARK = {
  bg: '#131313',
  surface: '#1c1c1c',
  surface2: '#262626',
  hairline: '#2a2a2a',
  ink: '#faf9f5',
  inkMute: '#949494',
  inkSubtle: '#62666d',
  accent: '#cc785c',  // 珊瑚保留为主
  accentPress: '#a9583e',
  onAccent: '#ffffff',
  correct: '#3cffd0', // 薄荷
  wrong: '#5200ff',   // 紫外
  cardTint: [],       // 深色弃用分类慕斯彩
  radiusCard: '8rpx',
  radiusBtn: '4rpx',
  radiusPill: '9999rpx',
};

module.exports = { LIGHT, DARK };
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx jest tests/utils/tokens.test.js`
Expected: PASS（4 tests）

- [ ] **Step 5: 生成 `styles/tokens.wxss`**

写 `styles/tokens.wxss`，值与 `theme-tokens.js` 的 `LIGHT`/`DARK` 对齐（作为 CSS 变量的运行载体）：

```css
/* ── 全局语义 token：浅色 Bento ── */
page {
  --bg: #faf9f5;
  --surface: #ffffff;
  --surface-2: #faf9f5;
  --hairline: #e8e6e1;
  --ink: #141413;
  --ink-mute: #6c6a64;
  --ink-subtle: #9a9690;
  --accent: #cc785c;
  --accent-press: #a9583e;
  --on-accent: #ffffff;
  --correct: #07c160;
  --wrong: #e64340;
  --card-tint-1: #fdf3ec;
  --card-tint-2: #f4f4f7;
  --card-tint-3: #eef4f0;
  --card-tint-4: #f5f1f8;
  --card-tint-5: #fbf1ec;
  --card-tint-6: #eef6f7;
  --radius-card: 16rpx;
  --radius-btn: 12rpx;
  --radius-pill: 9999rpx;
}

/* ── 深色 Editorial ── */
@media (prefers-color-scheme: dark) {
  page {
    --bg: #131313;
    --surface: #1c1c1c;
    --surface-2: #262626;
    --hairline: #2a2a2a;
    --ink: #faf9f5;
    --ink-mute: #949494;
    --ink-subtle: #62666d;
    --accent: #cc785c;
    --accent-press: #a9583e;
    --on-accent: #ffffff;
    --correct: #3cffd0;
    --wrong: #5200ff;
    --card-tint-1: #1c1c1c;
    --card-tint-2: #1c1c1c;
    --card-tint-3: #1c1c1c;
    --card-tint-4: #1c1c1c;
    --card-tint-5: #1c1c1c;
    --card-tint-6: #1c1c1c;
    --radius-card: 8rpx;
    --radius-btn: 4rpx;
    --radius-pill: 9999rpx;
  }
}
```

- [ ] **Step 6: 运行全量单测确认无回归**

Run: `npm test`
Expected: 全绿（现有 + 新增 tokens 测试）

- [ ] **Step 7: Commit**

```bash
git add styles/tokens.wxss utils/theme-tokens.js tests/utils/tokens.test.js
git commit -m "feat: 新增双主题语义 token 层（浅色 Bento / 深色 Editorial）"
```

---

### Task 2: 启用 darkmode + 系统组件主题（`app.json` / `theme.json`）

**Files:**
- Modify: `app.json`
- Create: `theme.json`

**Interfaces:**
- Consumes: Task 1 的 `--bg`/`--accent` 等（nav 用 `theme.json` 兜底）
- Produces: `darkmode: true` 使 `@navBg` 等占位符按系统主题取 `theme.json` 对应分支值。

- [ ] **Step 1: 修改 `app.json`**

在现有 `window` 节点加 `@` 占位符，并在顶层加 `darkmode`/`themeLocation`：

```json
  "window": {
    "navigationBarBackgroundColor": "@navBg",
    "navigationBarTextStyle": "@navText",
    "backgroundTextStyle": "@bgText",
    "backgroundColor": "@bg",
    "navigationBarTitleText": "刷个冯题"
  },
  "darkmode": true,
  "themeLocation": "theme.json",
  "style": "v2",
```

- [ ] **Step 2: 新建 `theme.json`**

```json
{
  "light": {
    "navBg": "#faf9f5",
    "navText": "black",
    "bg": "#faf9f5",
    "bgText": "dark"
  },
  "dark": {
    "navBg": "#131313",
    "navText": "white",
    "bg": "#131313",
    "bgText": "light"
  }
}
```

- [ ] **Step 3: 改 `app.wxss` 引用 token（在 `page` 顶部加 `@import`）**

把 `app.wxss` 第一行前加：

```css
@import "styles/tokens.wxss";
```

并把 `page` 的背景改为 token（第 10 行 `background-color: #faf9f5;` → `background-color: var(--bg);`）。

- [ ] **Step 4: 用 wechatide 验证深色下 nav 无刺眼白底**

Run（连接后编译并切系统深色）——见 Task 6 集中验证；本步手动确认 `theme.json` 语法合法（`node -e "JSON.parse(require('fs').readFileSync('theme.json'))"`）。

- [ ] **Step 5: Commit**

```bash
git add app.json theme.json app.wxss
git commit -m "feat: 启用跟随系统 darkmode（app.json + theme.json + 全局 token 引入）"
```

---

### Task 3: 全局组件样式 token 化（`app.wxss`）

**Files:**
- Modify: `app.wxss`（`.btn-primary` / `.btn-secondary` / `.tag-*` / `page` 字体与底）

**Interfaces:**
- Consumes: Task 1 变量；Task 2 已 `@import`
- Produces: 全局 `.btn-primary`、`.tag` 等变为 token 引用，深色自动适配。

- [ ] **Step 1: 改写 `app.wxss` 的 CTA 与 tag**

把硬编码色替换（`app.wxss` 现有 `.btn-primary` 等）：

```css
.btn-primary {
  background: var(--accent);
  color: var(--on-accent);
  border: none;
  border-radius: var(--radius-btn);
  padding: 24rpx 40rpx;
  font-size: 30rpx;
  font-weight: 600;
  text-align: center;
  letter-spacing: 2rpx;
}
.btn-primary:active { background: var(--accent-press); }
.btn-primary::after { border: none; }

.btn-secondary {
  background: var(--surface);
  color: var(--accent);
  border: 2rpx solid var(--hairline);
  border-radius: var(--radius-btn);
  padding: 24rpx 40rpx;
  font-size: 30rpx;
  font-weight: 500;
  text-align: center;
}
.btn-secondary:active { color: var(--accent-press); border-color: var(--accent-press); }

.tag-green { background: rgba(7, 193, 96, .1); color: var(--correct); }
.tag-gray  { background: rgba(6, 6, 6, .04); color: var(--ink-subtle); }
.tag-red   { background: rgba(230, 67, 64, .1); color: var(--wrong); }
.tag-blue  { background: rgba(24, 144, 255, .1); color: #1890ff; }
```

并把 `page` 的 `color: #141413;` → `color: var(--ink);`。

- [ ] **Step 2: `npm test` 确认无回归**

Run: `npm test` → 全绿

- [ ] **Step 3: Commit**

```bash
git add app.wxss
git commit -m "refactor: 全局按钮与标签样式改用语义 token"
```

---

### Task 4: 首页 `index.wxss` 双主题化（Bento 浅色 + Editorial 深色）

**Files:**
- Modify: `pages/index/index.wxss:1-378`

**Interfaces:**
- Consumes: Task 1 变量；Task 3 全局已 token 化
- Produces: 首页浅色呈 Bento（白卡 + 发丝线 + 慕斯彩 + 16rpx 圆角），深色呈 Editorial（近黑 + 非等宽标签 + 顶彩条），仅样式层改动。

- [ ] **Step 1: 保留入场动画，替换卡片为 token 驱动**

将 `.featured-card` 改为白卡 + hairline + 慕斯彩分类（`index.wxss` 约 262-272 行）：

```css
.featured-card {
  flex: 0 0 48%;
  margin-bottom: 20rpx;
  background: var(--surface);
  border: 1rpx solid var(--hairline);
  border-radius: var(--radius-card);
  padding: 28rpx 24rpx;
  display: flex;
  flex-direction: column;
  position: relative;
  box-sizing: border-box;
}
.featured-card:active { background: var(--surface-2); }
```

分类慕斯彩（在 WXML 加 `tint` class，或按 catName 用 `--card-tint-*`，本步在 wxss 提供 6 个 tint 类并保持 WXML 兼容——采用在 `.featured-card` 上加 data-驱动 class）：

```css
.featured-card.tint-1 { background: var(--card-tint-1); }
.featured-card.tint-2 { background: var(--card-tint-2); }
.featured-card.tint-3 { background: var(--card-tint-3); }
.featured-card.tint-4 { background: var(--card-tint-4); }
.featured-card.tint-5 { background: var(--card-tint-5); }
.featured-card.tint-6 { background: var(--card-tint-6); }
.featured-card.tint-1,
.featured-card.tint-2,
.featured-card.tint-3,
.featured-card.tint-4,
.featured-card.tint-5,
.featured-card.tint-6 { border: 1rpx solid transparent; }
```

> 说明：深色下 `--card-tint-*` 全部等于 `--surface`，故分类色自动退化为统一深卡；分类区分改用顶彩条（见 Step 3）。为避免改 WXML，顶部 hero / tabs / category 标题等仍用 token。

- [ ] **Step 2: Hero / 标题 / CTA token 化**

将 `.brand-title`、`.cta-text`、`.brand-link`、`.view-all-text` 等硬编码色替换（`index.wxss` 各对应行）：

```css
.brand-title { color: var(--ink); }
.cta-text { color: var(--on-accent); }
.brand-cta { background: var(--accent); }
.brand-cta:active, .cta-hover { background: var(--accent-press); }
.brand-link { color: var(--ink-mute); }
.brand-dot { color: var(--ink-mute); }
.view-all-text { color: var(--accent); }
.empty-cat-text { color: var(--ink-subtle); }
.icp { color: var(--ink-subtle); }
```

- [ ] **Step 3: 深色 Editorial 顶彩条 + 等宽标签（`@media dark`）**

在 `index.wxss` 末尾追加深色专项：

```css
@media (prefers-color-scheme: dark) {
  .category-tab { color: var(--ink-subtle); }
  .category-tab.active { color: var(--accent); border-bottom-color: var(--accent); }
  .mode-capsule-item.active { background: var(--accent); color: var(--on-accent); }
  .brand-title { font-family: var(--font-serif); letter-spacing: -3rpx; }

  /* Editorial：顶彩条 + 等宽标签 */
  .featured-card { border-radius: var(--radius-card); }
  .featured-card .featured-card-category {
    font-family: var(--font-mono);
    text-transform: uppercase;
    letter-spacing: 2rpx;
    color: var(--correct);
  }
  .featured-card-top .featured-card-name { letter-spacing: -2rpx; }

  /* 顶彩条由 Task 5 添加真实 <view class="topbar"> 元素 + 对应规则 */
}
```

- [ ] **Step 4: `npm test` 无回归 + 编译验证**

Run: `npm test` → 全绿
Run: 微信开发者工具编译主包 → 无样式报错

- [ ] **Step 5: Commit**

```bash
git add pages/index/index.wxss
git commit -m "feat: 首页接入双主题（浅色 Bento / 深色 Editorial）"
```

---

### Task 5: 首页 `index.wxml` 可选微调（分类 tint + 顶彩条 class）

**Files:**
- Modify: `pages/index/index.wxml`
- Test: 依赖视觉验证（wechatide）

**Interfaces:**
- Consumes: Task 4 的 `.featured-card.tint-N` 与深色顶彩条
- Produces: 卡片按分类带 `tint-N` class；深色下带分类色伪元素。

- [ ] **Step 1: 给 `featured-card` 加 tint class（用 item 分类序号）**

在 `index.wxml` 第 50-58 行的 `featured-card` 增加 `tint` class（按分类映射）：

```xml
<view
  class="featured-card tint-{{item._tint}}"
  wx:for="{{featuredTools}}"
  ...
```

`index.js` 里为每项注入 `_tint`（1-6，按 `_catName` 稳定映射）：

```js
const TINTS = { 计算机网络: 1, 操作系统: 2, 密码学: 3, '算法 & 数据结构': 4, 编译原理: 5 };
_tint: TINTS[catName] || 6,
```

（在 `index.js` 的 `map` 里追加该字段。）

- [ ] **Step 2: 深色顶彩条伪元素（`style` 属性）**

`index.wxml` 卡片内顶部加一条色带（深色生效）：

```xml
<view class="featured-card tint-{{item._tint}}">
  <view class="topbar"></view>
  ...
</view>
```

（`index.wxss` 加 `.featured-card .topbar { height: 5rpx; background: var(--correct); }`，按 tint 换色可选。）

- [ ] **Step 3: 用 wechatide 浅深色各截图比对**

见 Task 6 集中验证。

- [ ] **Step 4: Commit**

```bash
git add pages/index/index.wxml pages/index/index.js
git commit -m "feat: 首页卡片按分类分色 + 深色顶彩条"
```

---

### Task 6: 视觉验证（wechatide MCP 浅/深截图）

**Files:** 无（仅验证）
**Interfaces:** 依赖 Tasks 1-5。

- [ ] **Step 1: 连接 devtools 并编译**

```bash
wechatide -c "Claude Code" check_wechatide_status --skill-version 0.3.9
```

- [ ] **Step 2: 浅色截图 + 深色截图**

用 `simulator_screenshot` 各取一张，检查文字对比度、卡片间距、CTA 可见性；深色下切换系统主题后重截。

- [ ] **Step 3: 若发现问题 → 回 Task 4/5 调整，再验证。**

---

### Task 7: 工具页 token 迁移（35 个 wxss）

**Files:**
- Modify: `pages/*/*.wxss`（硬编码结构性色）与 `package-tools/*/*.wxss`

**Interfaces:**
- Consumes: Task 1 token
- Produces: 工具页在浅/深色下继承全局配色；数据可视化固有色保留。

- [ ] **Step 1: 提取替换清单**

结构性色映射（用脚本或 grep 逐个确认，只碰背景/卡片/文字/主操作）：
| 硬编码 | 替换为 |
|---|---|
| `#faf9f5`（底） | `var(--bg)` |
| `#efe9de`（卡） | `var(--surface)` |
| `#e8e0d2` / `#e5dfd5`（hover/深卡） | `var(--surface-2)` |
| `#141413`（主文字） | `var(--ink)` |
| `#6c6a64` / `#8e8b82`（次要） | `var(--ink-mute)` / `var(--ink-subtle)` |
| `#cc785c` / `#a9583e` | `var(--accent)` / `var(--accent-press)` |
| `#07c160` | `var(--correct)` |
| `#e64340` | `var(--wrong)` |

- [ ] **Step 2: 逐页 `grep -rn` 校验无误伤**

```bash
grep -rnE "#efe9de|#faf9f5|#141413|#cc785c" pages/ package-tools/
```

- [ ] **Step 3: 清理残余未替换的旧色（若该页无对应语义）**

保留数据可视化图元色。

- [ ] **Step 4: 分批运行 `npm test` + 编译确认无报错**

Run: `npm test` → 全绿

- [ ] **Step 5: Commit（可分批）**

```bash
git add pages/ package-tools/
git commit -m "refactor: 工具页结构性色改用全局语义 token"
```

---

### Task 8: 全局验证 + 收尾

**Files:** 无
**Interfaces:** 依赖全部。

- [ ] **Step 1: `npm test` 全绿**
- [ ] **Step 2: wechatide 深色模式抽查 3 个工具页对比度**
- [ ] **Step 3: `ecc:code-reviewer` 审查**
- [ ] **Step 4: 更新 `.claude/HANDOFF.md` / `PROJECT_HANDOFF.md` 记录新 token 体系与双主题决策**

Commit: `docs: 记录双主题 token 体系与深色决策`

---

## Self-Review

**1. Spec coverage（对照 `2026-08-23-dual-theme-redesign.md`）：**
- §3 Token 架构 → Task 1（tokens.wxss + theme-tokens.js）
- §4 深色实现 → Task 2（app.json + theme.json + 媒体查询）
- §5 首页改造 → Task 4+5
- §6 工具页继承 → Task 7
- §7 测试 → 各 Task + Task 6/8
- §8 风险回滚 → 见「Global Constraints」及任务分批 commit
- §9 未决项默认：顶彩条（Task 5）、弃用 tint（Task 1 DARK 值）、次要链接 `--ink-mute`（Task 4）均已覆盖。

**2. Placeholder scan：** 无 TBD/TODO；Tool 页迁移属"按映射表替换"，映射表已给出、无含糊"适当处理"。

**3. Type consistency：** `theme-tokens.js` 的 `cardTint` 是数组、wxss 用 `--card-tint-N`；`radiusCard`/`radiusBtn` 与 wxss `--radius-card`/`--radius-btn` 对应；`LIGHT`/`DARK` 字段名（camelCase）与 wxss（kebab-case）在 Step 5 的 $LIGHT/$DARK 映射中明确。`index.js` 注入 `_tint` 字段，Task 5 的 wxss/wxml 一致引用。
