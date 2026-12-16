## 变更摘要 / Summary

<!-- 简述本次 PR 解决的问题、新增的算法引擎或架构改进 -->

## 涉及模块 / Scope

- [ ] `utils/` 纯 JS 算法与核心引擎
- [ ] `package-tools/` 交互式教学工具页面
- [ ] `pages/` 或 `components/` 公共页面/组件
- [ ] `styles/` 或 `utils/theme-tokens.js` 设计系统 Token
- [ ] `tests/` 单元测试、契约测试或烟雾测试
- [ ] 文档 / CI / 仓库配置

## 质量门禁清单 / Checklist

- [ ] 已运行 `npm run check` 且全部通过（ESLint + 单测 + 结构契约 + 25 工具烟雾）
- [ ] 核心算法逻辑解耦至 `utils/`（无 `wx.*` 耦合），并补充了对应 Jest 单元测试
- [ ] 未引入第三方运行时依赖，不破坏主包 / `package-tools/` 分包体积上限
- [ ] UI 改动已验证**浅色模式与深色模式**双主题效果，未使用 `box-shadow`
- [ ] 页面挂载 `navThemeBehavior`，并在 `onUnload` / `detached` 中清理定时器
