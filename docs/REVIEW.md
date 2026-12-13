# 代码审查体系（25 工具三层漏斗）

本项目有 35 个页面（含 25 个 CS 教学工具）和 68+ 个工具模块，单靠 AI 全量通读既耗时又容易稀释注意力。审查拆为三层，**能由脚本和单测拦截的问题，绝不留给 AI 人工检查**。

## 第一层：零 Token 静态门禁（<2s）

```bash
npm run check   # 依次运行 lint + audit + test
```

- **ESLint（`npm run lint`）**：拦截 `var`、`const` 误赋值、未定义/未使用变量、残留 `console.log`、弱相等 `==` 等机械错误。
- **小程序静态审计（`npm run audit` → `scripts/audit-miniapp.js`）**：
  - `app.json` ↔ `utils/tool-data.js` ↔ 物理 4 文件（`.js/.json/.wxml/.wxss`）一致性
  - 分包边界（禁止在 `pages/` 放 CS 工具）与主/分包体积预算（微信 2MB 上限告警）
  - 定时器泄漏检查（使用 `setInterval`/`setTimeout` 的页面必须定义 `onUnload` 并清理）
  - WXML 事件绑定检查（`bindtap`/`catchtap`/`bindinput`/`bindchange` 目标方法必须在对应 `.js` 中存在）
  - WXSS `@import` 路径有效性校验
  - `onLoad` 中 `JSON.parse(options...)` 异常保护检查

## 第二层：统一参数化契约测试

`tests/pages/all-tools-smoke.test.js` 自动读取 `utils/tool-data.js` 中全部 25 个工具，对每个页面执行统一契约验证：
- 合法注册 `Page(config)` 且挂载 `navThemeBehavior`
- `onLoad({})` / `onReady()` / `onShow()` / `onUnload()` 全生命周期无异常抛出
- 卸载后无残留未清理定时器

新增工具只要注册进 `tool-data.js`，自动获得烟雾测试保护，无需复制样板页面测试。

## 第三层：增量 / 分域并行 AI 深度审查

在 `npm run check` 全绿的前提下，AI 审查只聚焦静态工具查不出的高价值问题：**算法数学正确性、边界输入、状态机一致性、setData 性能与教学交互清晰度**。

### 场景 1：日常迭代（Diff 增量审查）

只审查本次改动涉及的文件及其关联的 `utils/` / 页面 / 测试：

```bash
npm run review:shards -- --diff master
```

按两轴审查：**规范一致性**（对照 `AGENTS.md` / `docs/DESIGN.md`）与 **逻辑正确性**（对照需求或改动意图），跳过 ESLint/审计已覆盖项。

### 场景 2：全量巡检（6 分片并行审查）

运行分片生成器获取按 CS 学科切分的 6 个高内聚分片（每片 3–8 个工具，互不重叠）：

```bash
npm run review:shards           # 查看分片清单与代码量
npm run review:shards -- --json # 输出 JSON 供并行 SubAgent / Workflow 直接消费
```

| 分片 | 范围 | 专项审查重点（Rubric） |
|---|---|---|
| `core` | 刷题核心 + 首页 + 驾驶舱（10 页） | 存储级联一致性、导入解析边界、练习/考试模式状态完整性 |
| `network` | 计算机网络（8 工具） | CIDR/子网边界（/0、/31、/32）、MTU 8 字节对齐、协议状态转换准确性 |
| `os` | 操作系统（5 工具） | 调度甘特图指标公式、页面置换帧状态、银行家安全序列与死锁检测、信号量竞态 |
| `crypto` | 密码学（5 工具） | 测试向量一致性（AES/SHA-256/RSA/DH）、模逆/大数溢出边界、边界密钥处理 |
| `algo` | 算法与数据结构（3 工具） | 步骤回放不可变性、B+ 树分裂合并阶数边界、图遍历去重与高频 `setData` |
| `compiler` | 编译原理（4 工具） | Thompson/子集构造 ε-闭包收敛、左递归检测与 FIRST/FOLLOW 固定点、词法最长匹配 |

**汇总原则**：每个分片独立输出「严重级 / 文件:行号 / 根因 / 修复建议」（限 400 字内），主会话仅去重与按严重级排序，不重复重读源码。
