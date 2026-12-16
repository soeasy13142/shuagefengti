# Tests

Jest 测试目录，包含：
- `tests/utils/` — `utils/` 纯逻辑单元测试与双主题 Token / WCAG 对比度回归测试
- `tests/miniapp-contracts.test.js` — 小程序结构契约测试（路由/分包/体积/require/WXML事件/WXSS导入/定时器）
- `tests/pages/` — 首页与工具页逻辑测试及 25 工具统一契约烟雾测试（`all-tools-smoke.test.js`）
- `tests/__mocks__/wx.js` — 微信小程序 API Mock

运行全部门禁：`npm run check`；单独查看覆盖率：`npm run test:coverage`。
