# 2026-08-23 深色导航栏 + 分类色条修复
> 分支 refactor/dual-theme-redesign，不合并不 push。实测（miniprogram-automator）：
> wx.getSystemInfoSync().theme = dark；wx.setNavigationBarColor 有效（导航从白(215)变深(25)且跨页保持）。

## 问题 A：导航栏/状态栏深色不变
- 现象：页面内容走 prefers-color-scheme 变深，但原生导航栏仍浅色（theme.json @navBg 未实时生效）。
- 方案（JS 强保证）：新增 utils/nav-theme.js——读 wx.getAppBaseInfo().theme 回退 getSystemInfoSync().theme；
  按主题调 wx.setNavigationBarColor（深 bg#131313/frontColor #ffffff；浅 bg#faf9f5/frontColor #000000）；
  Behavior 在每页 show 时 apply；app.js 注册 wx.onThemeChange 实时切换。
- 保留 theme.json（真机主机制），JS 兜底保证，二者不冲突。

## 问题 B：卡片顶彩条/分类 chip 统一薄荷绿、无分类区分
- 方案：按分类配色（5 类），复用 index.js 已有 _tint 索引；顶彩条与 chip 改用分类强调色，收敛薄荷用量。
- 颜色值：待用户确认（D2）。

## 实施 & 提交（细粒度）
1. A：nav-theme.js + app.js + 各页 behaviors —— 1 commit
2. B：tokens 分类色 + index 顶彩条/chip 按色 —— 1 commit
3. 全量 npm test + 深色截图复核