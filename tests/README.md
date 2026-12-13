# Tests

Jest 测试目录，包含：
- `tests/utils/` — `utils/` 纯逻辑单元测试与双主题 Token / WCAG 对比度回归测试
- `tests/pages/` — 刷题引擎集成测试及 25 工具统一契约烟雾测试（`all-tools-smoke.test.js`）
- `tests/__mocks__/wx.js` — 微信小程序 API Mock

运行全部门禁：`npm run check`；单独查看覆盖率：`npm run test:coverage`。审查体系见 [`docs/REVIEW.md`](../docs/REVIEW.md)。
