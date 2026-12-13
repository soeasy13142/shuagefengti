# 刷个冯题

[English](README_EN.md)

微信小程序计算机科学教育工具集：Markdown 刷题 + 25 个交互式教学工具，涵盖计算机网络、操作系统、密码学、算法与编译原理。

所有数据都在本机。不接后端、不需要账号——你导进去的题、刷过的记录、错题本都保存在你的手机里。

最初只想做一个本地刷题工具；后来陆续加了 25 个交互式教学工具，分计算机网络、操作系统、密码学、算法与数据结构、编译原理五大门类，逐渐变成了一个有点"瑞士军刀"感觉的学习助手。

## 1. 功能清单（25 个计算机科学教育工具）

### 刷题核心

| 模块 | 简介 |
|---|---|
| 刷题 | MVP 核心。Markdown 导入，五种题型，练习/考试模式，自动错题入栈 |
| 学习驾驶舱 | 累计统计、题型雷达、7 天趋势、本地规则智能建议 |

### 计算机网络（8 个）

| 工具 | 简介 |
|---|---|
| 子网计算器 | IP/CIDR 计算 + 32 位二进制可视化 + AND 运算动画 |
| TCP 动画机 | TCP 状态机交互，三次握手/四次挥手逐步骤演示 |
| TLS 动画机 | TLS 1.3 握手协议 step-by-step 动画，ECDHE→HKDF 密钥派生 |
| DNS 解析器 | 域名解析过程模拟，递归/迭代查询，缓存命中与 CNAME 追踪 |
| HTTP 解析器 | HTTP 请求/响应报文逐字段拆解，16 个核心状态码速查 |
| IP 分片可视化 | MTU 分片过程动画，片偏移 8 字节对齐规则演示 |
| NAT 模拟器 | SNAT/DNAT 多场景模拟，NAT 映射表实时更新 |
| Nginx 配置生成器 | 填表即出 nginx server block 配置，一键复制部署 |

### 操作系统（5 个）

| 工具 | 简介 |
|---|---|
| 进程调度可视化 | FCFS/SJF/RR/MFQ 四种算法，甘特图回放，多维指标对比 |
| 内存分页可视化 | 逻辑地址→物理地址转换，LRU/FIFO 置换算法动画 |
| 死锁模拟器 | 资源分配图编辑 + 银行家算法安全状态判断 |
| 磁盘调度可视化 | SCAN/C-SCAN/LOOK/C-LOOK 磁头移动动画 |
| 同步互斥演示 | 生产者-消费者问题，信号量 P/V 操作可视化 |

### 密码学（5 个）

| 工具 | 简介 |
|---|---|
| RSA 演算器 | 密钥生成→加密解密，扩展欧几里得求模逆逐行推导 |
| AES 演示 | 128-bit 密钥 10 轮加密，SubBytes→ShiftRows→MixColumns→AddRoundKey 逐轮展示 |
| DH 密钥交换 | Diffie-Hellman 协议可视化，附 MITM 中间人攻击模拟 |
| SHA-256 演示 | 64 轮压缩函数运算全过程，雪崩效应对比 |
| 密码工具箱 | 凯撒/维吉尼亚/栅栏密码加解密 + 暴力破解 + 频率分析 |

### 算法 & 数据结构（3 个）

| 工具 | 简介 |
|---|---|
| 排序可视化 | 选择/冒泡/快速排序 + 步骤回放，速度可调 |
| 数据结构可视化 | BST、栈队列、哈希表、图 BFS/DFS 四种模式 |
| B+ 树可视化 | 阶数 m 可调，节点分裂与合并，范围查询路径高亮 |

### 编译原理（4 个）

| 工具 | 简介 |
|---|---|
| Regex→DFA | Thompson 构造法 NFA→子集构造法 DFA，DFA 模拟运行 |
| LL(1) 分析器 | FIRST/FOLLOW 集计算，预测分析表构造，串分析过程回放 |
| 词法分析器 | 逐字符 Token 化，最长匹配原则，符号表构建 |
| AST 构建器 | 递归下降解析 → 抽象语法树 → 语法制导翻译求值 |

## 2. 设计风格

启用跟随系统深浅色模式，采用 **浅色 Bento / 深色 Editorial** 双主题体系，零阴影，结构色统一使用语义 CSS Token（`utils/theme-tokens.js` → `styles/tokens.wxss`）。详细规范见 [docs/DESIGN.md](docs/DESIGN.md)。

## 3. 技术栈

- 微信小程序原生框架（WXML + WXSS + JS）
- 纯本地存储（`wx.setStorageSync`）
- Markdown 解析：纯正则手写（不引第三方库，控包大小）
- 质量门禁：ESLint + 小程序静态审计 + Jest（当前 69 suites / 1095 tests）
- 详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## 4. 快速开始

```bash
npm install
npm run check   # ESLint + 小程序静态审计 + 全量单测
```

然后用微信开发者工具打开项目根目录即可。

导入试题：进入"开始刷题"→"导入试卷"，选一个 Markdown 文件（格式参考 `tests/fixtures/test-questions.md`）。

## 5. 文档导航

| 文档 | 用途 |
|---|---|
| [AGENTS.md](AGENTS.md) | Coding Agent 权威规范（`CLAUDE.md` 直接引用此文件） |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 目录边界、刷题数据流、本地存储键与新增工具路径 |
| [docs/DESIGN.md](docs/DESIGN.md) | 双主题设计系统规范（浅色 Bento / 深色 Editorial） |
| [docs/REVIEW.md](docs/REVIEW.md) | 25 工具三层代码审查体系（静态门禁 / 烟雾测试 / 分片 Review） |
| [docs/DEVTOOLS.md](docs/DEVTOOLS.md) | 微信开发者工具调试（MCP / `wechatide-skill` / CLI） |
| [docs/plans/](docs/plans/) | 实施计划归档与新增计划目录 |

## 6. 项目目录

```text
├── app.{js,json,wxss}           入口和全局配置（含 theme.json）
├── pages/                       10 个主包核心页（首页、刷题全流程、错题本、驾驶舱、全部工具）
├── package-tools/               25 个 CS 教学工具（统一分包）
├── components/                  5 个公共组件
├── styles/                      全局语义 Token 与工具共享样式
├── utils/                       70 个纯 JS 模块（算法、注册表、存储、主题）
├── tests/                       Jest 单测 + 25 工具统一烟雾测试（69 suites / 1095 tests）
├── scripts/                     静态审计门禁、Review 分片、DevTools MCP
└── docs/                        架构 / 设计 / 审查 / 调试文档
```

## 7. 仓库说明

以下文件仅保留在本地，不入 git（已在 `.gitignore`）：

- `TCP.pdf` — 网络协议参考资料（3 MB 二进制）
- `idea.md` — 个人想法草稿

历史归档与过期文档位于 [docs/archive/](docs/archive/)。
