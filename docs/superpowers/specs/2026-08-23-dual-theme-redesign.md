# 双主题首页重构设计（浅色 Bento / 深色 Editorial）

- 日期：2026-08-23
- 状态：设计评审中
- 范围：首页（`pages/index`）+ 全局设计 token
- 方向：浅色 = Bento（方案 A），深色 = Editorial（方案 D）

---

## 1. 背景与目标

当前首页（`pages/index`）使用"暖奶油画布"风格：7 张同规格同色暖卡 `#efe9de` 平铺在奶油底 `#faf9f5` 上，圆角 24rpx、零阴影、标签胶囊三套并存。问题：

- 同色系大面积平铺，**缺乏视觉节奏与主次**，显得"发闷、像纸草稿"。
- 卡片千篇一律，25 个工具信息量大但无层级。
- CTA 珊瑚 `#cc785c` 在奶油底上对比偏弱，第一眼焦点不足。

**目标**：引入**双主题**（跟随系统切换）：
- **浅色模式 = Bento**：白卡 + 发丝线 + 按分类的慕斯浅彩，编辑式、干净、信息清晰，保品牌暖奶油底 + 珊瑚 CTA。
- **深色模式 = Editorial**：近黑画布 + 等宽 UPPERCASE 标签 + 900 超重标题 + 彩色顶条，高反差、杂志感，强调色保留珊瑚。

**非目标**：不逐页重排 25 个工具页布局；仅让工具页继承新 token 的配色 / 字体 / 圆角。

---

## 2. 已确认决策（评审前锁定）

| 维度 | 决策 |
|---|---|
| 方向 | 浅色 = Bento（A），深色 = Editorial（D） |
| 范围 | 首页 + 全局 token（工具页自动继承，不重排） |
| 深色触发 | **跟随系统**（`darkmode: true` + `theme.json` + `themeLocation`） |
| 深色主强调 | **珊瑚 `#cc785c` 保留为主**；薄荷 `#3cffd0`（正确/活跃）+ 紫外 `#5200ff`（次要强调）仅作语义色 |
| 技术现状 | 无 darkmode 设施、颜色全硬编码 → 先建 token 层，再双主题 |

技术前提已验证：基础库 `2.25.4` ≥ 2.11.0 ✓；`app.json` 已有 `window` 节点 ✓；`app.wxss` 已用 `page` + CSS 变量 ✓。

---

## 3. Token 架构

### 3.1 语义变量（新建 `styles/tokens.wxss`）

浅色/深色两套共用**同一组语义变量名**，深浅主题只在值上不同，页面只引用语义名。

| 语义名 | 浅色（Bento） | 深色（Editorial） | 用途 |
|---|---|---|---|
| `--bg` | `#faf9f5` | `#131313` | 页面底 |
| `--surface` | `#ffffff` | `#1c1c1c` | 默认卡片 |
| `--surface-2` | `#faf9f5` | `#262626` | 次级面板 / hover |
| `--hairline` | `#e8e6e1` | `#2a2a2a` | 分隔线 / 卡片边（浅色无投影靠这个分层） |
| `--ink` | `#141413` | `#faf9f5` | 主文字 / 标题 |
| `--ink-mute` | `#6c6a64` | `#949494` | 次要文字 |
| `--ink-subtle` | `#9a9690` | `#62666d` | 辅助 / 标签 |
| `--accent` | `#cc785c` | `#cc785c` | 主 CTA / 品牌 |
| `--accent-press` | `#a9583e` | `#a9583e` | CTA 按下 |
| `--on-accent` | `#ffffff` | `#ffffff` | CTA 上的文字 |
| `--correct` | `#07c160` | `#3cffd0`（薄荷） | 答对 / 正确 / 活跃 |
| `--wrong` | `#e64340` | `#5200ff`（紫外） | 答错 / 需复习 |
| `--card-tint-1..6` | `#fdf3ec / #f4f4f7 / #eef4f0 / #f5f1f8 / #fbf1ec / #eef6f7` | （深色用 `--surface`，不设 tint） | 首页卡片分类浅彩 |

### 3.2 字体栈（沿用 `app.wxss` 现有 `--font-sans` / `--font-serif` / `--font-mono`）

- 标题：`--font-serif`（Georgia / Songti SC）
- 正文：`--font-sans`（系统字）
- 深色模式 Editorial 的标签 / 时间戳 / 按钮：`--font-mono` + `text-transform: uppercase` + letter-spacing

### 3.3 圆角 token

| 名 | 浅色（Bento） | 深色（Editorial） |
|---|---|---|
| `--radius-card` | 16rpx | 8rpx（克制） |
| `--radius-btn` | 12rpx | 4rpx（近直角） |
| `--radius-pill` | 9999rpx | 9999rpx（pill） |

> Editorial 原味是直角；为兼顾可点面积，按钮用 4rpx 近直角，卡片 8rpx。

---

## 4. 深色模式实现（跟随系统）

### 4.1 配置

1. `app.json` 增加：
   ```json
   "window": {
     "navigationBarBackgroundColor": "@navBg",
     "navigationBarTextStyle": "@navText",
     "backgroundColor": "@bg",
     "backgroundTextStyle": "@bgText"
   },
   "darkmode": true,
   "themeLocation": "theme.json"
   ```
2. 新建 `theme.json`（字符串值；`@navBg` 等占位符由它按主题解析）：
   ```json
   {
     "light": {
       "navBg": "#faf9f5", "navText": "black",
       "bg": "#faf9f5", "bgText": "dark"
     },
     "dark": {
       "navBg": "#131313", "navText": "white",
       "bg": "#131313", "bgText": "light"
     }
   }
   ```
   > 微信约定：`theme.json` 顶层只有 `light` / `dark` 两个分支；`app.json` 中以 `@` 开头（如 `@navBg`）的属性占位符，会在运行时按系统主题取其对应分支值。`darkmode: true` + `themeLocation` 才会让这些 `@`-变量生效。

### 4.2 WXSS 变量注入

微信小程序「跟随系统」深色的两点机制（**以 `@`变量 + `theme.json` 为主，`prefers-color-scheme` 为辅**）：

**① `theme.json` = `@`变量机制（负责系统组件/导航栏）**

`app.json` 的 `window` 里 `navigationBarBackgroundColor: "@navBg"`，`@navBg` 的值在 `theme.json` 的 `light`/`dark` 分支里取：

```json
{
  "light": {
    "navBg": "#faf9f5", "navText": "black",
    "bg": "#faf9f5", "bgText": "dark"
  },
  "dark": {
    "navBg": "#131313", "navText": "white",
    "bg": "#131313", "bgText": "light"
  }
}
```

**② WXSS 内自定义变量（负责页面 / 卡片 / 文字）**

`styles/tokens.wxss` 定义两套值，用 `@media (prefers-color-scheme: dark)` 包裹深色分支（微信小程序基础库 ≥ 2.11.0 在 `darkmode: true` 时支持该媒体查询）：

```css
page {
  /* 浅色默认（Bento） */
  --bg: #faf9f5;
  --surface: #ffffff;
  ...
}
@media (prefers-color-scheme: dark) {
  page {
    /* 深色（Editorial） */
    --bg: #131313;
    --surface: #1c1c1c;
    ...
  }
}
```

> 关键：页面 / 卡片 / 文字都用自定义变量 `--*`，由媒体查询按系统切值；导航栏用系统组件 + `theme.json` 兜底。两者皆以系统偏好为准，无需 JS 手动切换。

---

## 5. 首页改造（`pages/index`）

### 5.1 结构（保持，仅换 token 引用）

现有 `.featured-card` / `.top-brand` / `.category-tabs` / `.mode-capsule` / `.view-all` 结构不变，只把硬编码色替换为 token 变量。

### 5.2 浅色（Bento）

- 画布 `--bg`；卡片 `--surface` + `1rpx` `--hairline` 边；圆角 `--radius-card`
- 卡片按分类套 `--card-tint-*` 慕斯浅彩
- 标题 Georgia；标签 pill 用 `--accent` 低饱和字
- CTA `--accent`

### 5.3 深色（Editorial）

- 画布 `--bg`（近黑）；卡片 `--surface`；标签/标题用 `--font-mono` + uppercase
- 卡片顶部 `--correct`（薄荷）/ `--accent`（珊瑚）/ `--wrong`（紫外）的 5rpx 色条，用于分类区分
- 标题字重 900，负 letter-spacing；强调色用 `--accent`（珊瑚）保留

---

## 6. 工具页继承策略

- 只改各工具页 wxss 里**硬编码的颜色**为语义 token（`--bg` / `--surface` / `--ink` / `--accent` / `--correct` / `--wrong`）。
- **不重排布局**，不改 WXML 结构。
- 逐个页排查，避免遗漏；深色下优先保证文字对比度（`--ink` 自动切换）。

---

## 7. 测试计划

- [ ] 首次：写 token 单元测试（`tokens` 导出两套值，断言深浅色各自关键 token 正确）。
- [ ] `npm test` 全绿（现有测试不得破坏）。
- [ ] 在微信开发者工具用 MCP（`simulator_screenshot`）浅色/深色各截图验证首页。
- [ ] 抽查 2-3 个工具页浅深色对比度。
- [ ] 全局 `npm test` + 手动编译无报错。

---

## 8. 风险与回滚

- **风险**：25 个工具页大量硬编码色，改造量大易遗漏 → 分批、每批编译确认。
- **回滚**：token 层先行，若深色效果不佳，可只保留浅色 Bento、临时关闭 `darkmode` 回滚。
- **兼容**：基础库 2.25.4 已满足；`theme.json` 若个别系统组件不生效，导航栏单独设 `navigationBarBackgroundColor` 兜底。

---

## 9. 未决项（评审确认）

1. 深色下卡片分类分色：用**顶彩条**（Editorial 原味）还是**可用 tint 淡色块**？——倾向顶彩条。
2. 深色下 `--card-tint-*` 是否完全弃用（统一 `--surface`）？——倾向统一，分类靠顶彩条 + 等宽标签区分。
3. 是否需要深色下也保留"答题记录·错题本"等次要链接的可点感（当前用 `--ink-mute`）。
