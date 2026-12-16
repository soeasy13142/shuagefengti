# Tests

[中文](README.md)

Jest test directory containing:

- `tests/utils/` — Pure JS unit tests for `utils/` plus dual-theme token sync & WCAG contrast tests
- `tests/miniapp-contracts.test.js` — MiniProgram structural contract checks (routes, subpackage boundary, 2MB size budget, `require()`/`@import`, WXML bindings, timer cleanup, dark-mode theme rules)
- `tests/pages/` — Page data tests (`index`, `sort-viz`, `nginx-gen`) and the unified 25-tool lifecycle smoke suite (`all-tools-smoke.test.js`)
- `tests/__mocks__/wx.js` — WeChat Mini Program API mock

Run the full gate with `npm run check`, or check coverage with `npm run test:coverage`.
