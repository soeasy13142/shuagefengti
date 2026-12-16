<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg" />
  <img alt="刷个冯题 · CS Visual Lab" src="docs/assets/banner-light.svg" width="100%" />
</picture>

<br />

# 刷个冯题 · CS 交互式算法与协议引擎

**纯原生微信小程序架构下的零依赖计算机科学可视化实验室**

简体中文 · [English](README_EN.md)

<p>
  <a href="https://github.com/soeasy13142/shuagefengti/actions/workflows/ci.yml">
    <img src="https://github.com/soeasy13142/shuagefengti/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/Tests-1%2C104%20passed%20(96.4%25%20cov)-077a3e?style=flat-square" alt="Tests" />
  <img src="https://img.shields.io/badge/Runtime%20Deps-0%20third--party-cc785c?style=flat-square" alt="Zero Runtime Dependencies" />
  <img src="https://img.shields.io/badge/Bundle-453KB%20main%20%7C%20716KB%20subpkg-0a5fc0?style=flat-square" alt="Bundle Size" />
  <img src="https://img.shields.io/badge/Theme-Light%20Bento%20%2F%20Dark%20WCAG%20AA-5f3396?style=flat-square" alt="Dual Theme WCAG AA" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-6c6a64?style=flat-square" alt="MIT License" />
  </a>
</p>

</div>

**刷个冯题** 是一款已正式发布上线的原生微信小程序（WXML + WXSS + JS），包含 **25 个计算机科学交互式算法与协议引擎**，覆盖计算机网络、操作系统、密码学、算法与数据结构、编译原理五大领域。

项目以高内聚低耦合为工程目标：**65 个纯 JS 核心引擎（`utils/`）与微信视图层完全解耦**，可脱离客户端在 Node.js 中毫秒级单测；**零第三方运行时依赖、零后端服务**，全量 25 个可视化工具压缩在 **716.5 KB** 分包内，并配备**单一真源双主题系统（WCAG AA）**与**四层自动化质量门禁（64 套件 / 1,104 测试）**。

---

## 线上体验（已发布微信小程序）

<table>
  <tr>
    <td width="168" align="center">
      <img src="docs/assets/miniprogram-qrcode.jpg" alt="刷个冯题 微信小程序码" width="144" />
    </td>
    <td>
      <strong>微信扫码直接体验，或微信搜索「刷个冯题」</strong><br /><br />
      <ul>
        <li><strong>已正式备案发布</strong>：微信端开箱即用，无需注册登录、无广告弹窗</li>
        <li><strong>100% 端侧本地计算</strong>：所有协议推演、矩阵加密、状态机构造与树分裂均在本地实时运算</li>
        <li><strong>跟随系统深浅色</strong>：自动切换浅色暖奶油 Bento 与深色暖碳纸墨（Warm Charcoal）双主题</li>
      </ul>
    </td>
  </tr>
</table>

---

## 界面预览

### 双主题设计系统（浅色暖奶油 Bento vs 深色暖碳纸墨）

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/preview-home-light.jpg" alt="首页浅色暖奶油 Bento 主题" width="260" /><br />
      <sub><strong>Light · 暖奶油 Bento</strong>（<code>#faf9f5</code> / <code>#cc785c</code>）</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/preview-home-dark.jpg" alt="首页深色暖碳纸墨主题" width="260" /><br />
      <sub><strong>Dark · 暖碳纸墨</strong>（<code>#161513</code> / <code>#dc8668</code> · WCAG AA）</sub>
    </td>
  </tr>
</table>
</div>

### 五大门类核心引擎实机画面

<div align="center">
<table>
  <tr>
    <td align="center" width="20%">
      <img src="docs/assets/preview-tcp-viz.jpg" alt="TCP 动画机实机画面" width="165" /><br />
      <sub><strong>计算机网络</strong><br />TCP 状态机与时序</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-cpu-sched.jpg" alt="进程调度可视化实机画面" width="165" /><br />
      <sub><strong>操作系统</strong><br />RR/MFQ 调度甘特图</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-aes-viz.jpg" alt="AES-128 演示实机画面" width="165" /><br />
      <sub><strong>密码学</strong><br />AES-128 4×4 轮变换</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-bplus-viz.jpg" alt="B+ 树可视化实机画面" width="165" /><br />
      <sub><strong>算法 & 数据结构</strong><br />B+ 树分裂与范围查找</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-regex-dfa.jpg" alt="Regex 转 DFA 实机画面" width="165" /><br />
      <sub><strong>编译原理</strong><br />Thompson NFA→DFA</sub>
    </td>
  </tr>
</table>
</div>

---

## 核心工程亮点与实测指标

| 工程维度 | 实测指标 | 实现与看护机制 |
|---|---|---|
| **运行时第三方依赖** | **0** | 无 ECharts、无外部图标库、无 Web 字体；`node_modules` 仅用于开发态测试与 Lint |
| **包体体积控制** | 主包 **453.1 KB** / 分包 **716.5 KB** | 分别仅占微信 2 MB 上限的 22.1% / 35.0%；`miniapp-contracts` 卡控 1.9 MB 硬阈值，`packOptions.ignore` 排除文档与测试 |
| **核心引擎规模** | **65** 个纯 JS 模块（`utils/`） | 零 `wx.*` 耦合，支持确定性步骤回放与 Node.js 直接调用；覆盖 **53,000+** 行源码与测试 |
| **核心测试覆盖率** | 行 **96.4%** · 函数 **99.45%** · 语句 **95.08%** | `npm run test:coverage` 实测（59 个纯引擎单测套件 + 边界输入校验） |
| **质量门禁耗时** | **64 套件 / 1,104 测试**（~1.1s） | `npm run check` 一键执行 ESLint + 单测 + 静态结构契约 + 25 工具统一烟雾测试 |
| **双主题无障碍** | **WCAG AA（≥ 4.5:1）** | `tests/utils/contrast.test.js` 自动校对深色对比度，`tokens.wxss.test.js` 校验 JS↔WXSS 同步 |

### 关键架构设计决策

1. **Headless 纯函数引擎与视图彻底解耦**
   所有核心算法（如 FIPS 197 AES-128 状态变换、Thompson NFA 与子集构造 DFA、LL(1) FIRST/FOLLOW 求解、B+ 树多阶分裂、银行家算法安全序列、TCP/TLS 协议状态机）均沉淀在 `utils/` 中，以纯函数与步骤帧数组输出状态，视图层（`package-tools/`）只做状态投影与交互调度。
2. **零依赖原生可视化渲染**
   针对小程序严苛的包体与启动性能约束，树结构、甘特图、协议时序箭头、状态转移图与 4×4 字节矩阵均采用原生 WXML/WXSS 布局与 Canvas 2D 构建，避免引入重型第三方可视化框架。
3. **单一真源（SSOT）防漂移设计**
   - **路由与元数据**：`app.json` 与 `utils/tool-data.js` 经由 `utils/tool-registry.js` 统一暴露，静态契约测试强制三方（配置 / 注册表 / 文件系统）零漂移。
   - **双主题色板**：`utils/theme-tokens.js` 为唯一色彩真源，派生 `styles/tokens.wxss` 与 `theme.json`，全页挂载 `navThemeBehavior`（`utils/nav-theme.js`）兜底原生导航栏主题同步，全站遵循零 `box-shadow` 与 `1px hairline` 层级体系。
4. **四层自动化质量门禁（`npm run check`）**
   - **L1 静态代码检查**：ESLint 10 按小程序 / Node / Jest 三套环境域分别校验（禁 `var`、禁残留 `console.log`）。
   - **L2 核心算法单测**：59 套 `tests/utils/*.test.js` 验证协议规则、密码学测试向量（如 FIPS 197）与边界条件。
   - **L3 静态结构契约**（[`tests/miniapp-contracts.test.js`](tests/miniapp-contracts.test.js)）：自动检查路由完整性、孤儿页面目录、分包边界与体积硬上限、`navThemeBehavior` 全页覆盖、定时器 `onUnload`/`detached` 清理、WXML 事件处理函数存在性、相对 `require()` 与 WXSS `@import` 解析。
   - **L4 25 工具统一烟雾**（[`tests/pages/all-tools-smoke.test.js`](tests/pages/all-tools-smoke.test.js)）：基于 [`tests/__mocks__/wx.js`](tests/__mocks__/wx.js) 自动挂载与卸载全部 25 个交互页面，防止生命周期异常。
5. **规范驱动的 AI-Native 开发工作流**
   项目以单一权威规范 [`AGENTS.md`](AGENTS.md) 约束目录边界、质量门禁、双主题 Token 与按 5 大学科域并行审查协议，配合渐进式文档（`docs/ARCHITECTURE.md`、`docs/DESIGN.md`、`docs/DEVTOOLS.md`）和 `miniprogram-automator` / `wechatide-skill` 自动化实机验收，形成可复用的高质量人机协同工程范式。

---

## 系统架构

```mermaid
flowchart TB
    subgraph Client["WeChat Mini Program Runtime (Zero External Runtime Deps)"]
        Entry["app.js / app.json / theme.json<br/>Global Darkmode & Lazy Code Loading"]

        subgraph MainPkg["Main Package (453.1 KB / 2 MB Limit)"]
            Pages["pages/ (2 Core Pages)<br/>index · tools-all"]
            Comps["components/ (4 Shared UI)<br/>intro-modal · tool-help-panel · inline-collapse · quick-tip-bubble"]
            Styles["styles/<br/>tokens.wxss · tools-shared.wxss"]
        end

        subgraph SubPkg["Unified Subpackage: package-tools/ (716.5 KB / 2 MB Limit)"]
            NetUI["Network (8 Tools)"]
            OsUI["OS (5 Tools)"]
            CryptoUI["Crypto (5 Tools)"]
            AlgoUI["Algo & DS (3 Tools)"]
            CompUI["Compiler (4 Tools)"]
        end

        subgraph Core["Headless Pure-JS Core: utils/ (65 Modules, 0 wx.* Coupling)"]
            SSOT["Single Source of Truth<br/>tool-data.js · tool-registry.js · theme-tokens.js · nav-theme.js"]
            Engines["5 Domain Algorithm & Protocol Engines<br/>Deterministic Step Generators & Pure Functions"]
        end
    end

    subgraph Gate["4-Tier Quality Gate (GitHub Actions CI · npm run check · ~1.1s)"]
        L1["L1 ESLint 10<br/>Multi-Env Static Rules"]
        L2["L2 Unit Tests<br/>59 Suites · 96.4% Line Cov"]
        L3["L3 Structural Contracts<br/>Routes · Budget · Timers · WXML · WCAG AA"]
        L4["L4 Page Smoke<br/>25-Tool Lifecycle Mount/Unload"]
    end

    Entry --> MainPkg
    Entry --> SubPkg
    Pages --> SSOT
    SubPkg --> SSOT
    SubPkg --> Engines
    SubPkg --> Comps
    SubPkg --> Styles
    Core -. "Tested directly in Node.js" .-> L2
    Client -. "Static Contract Analysis" .-> L3
    SubPkg -. "Automated Lifecycle" .-> L4
    Client -. "Lint Gate" .-> L1
```

### 目录边界

| 目录 | 定位与职责 | 硬性约束 |
|---|---|---|
| [`pages/`](pages/) | 主包 2 个导航页（首页 `index`、全部工具 `tools-all`） | 仅放导航核心页，不放教学工具 |
| [`package-tools/`](package-tools/) | 全量 25 个 CS 交互引擎页面（统一分包） | 全部工具集中分包，契约测试看护 ≤ 1.9 MB |
| [`utils/`](utils/) | 65 个纯 JS 算法引擎、工具注册表与设计 Token | CommonJS 纯函数优先，零 `wx.*` 耦合（`nav-theme.js` 除外） |
| [`components/`](components/) | 4 个跨页公共组件（引导弹窗、帮助面板、折叠区、提示气泡） | 统一使用语义 CSS Token |
| [`styles/`](styles/) | 全局 Token 样式（`tokens.wxss`）与工具共享样式 | 与 `utils/theme-tokens.js` 自动同步校对 |
| [`tests/`](tests/) | 59 套引擎单测 + 结构契约 + 25 工具烟雾 + `wx` API Mock | 总计 64 suites / 1,104 tests |
| [`scripts/`](scripts/) & [`.github/`](.github/) | DevTools 自动化脚本、CI 工作流与 Issue/PR 模板 | 已在 `project.config.json` 中排除出小程序编译包 |

---

## 25 个 CS 引擎矩阵与源码映射

### 五大门类总览

| 学科门类 | 工具数 | 核心算法 / 协议规范覆盖 | 纯 JS 引擎模块 |
|---|---:|---|---:|
| **计算机网络（Network）** | 8 | CIDR/位运算、TCP 状态机与快重传、TLS 1.3 (ECDHE/HKDF)、DNS 递归迭代、HTTP 报文解析、IPv4 MTU 分片重组、SNAT/NAPT/DNAT、Nginx 生成 | 16 模块 |
| **操作系统（OS）** | 5 | FCFS/SJF/RR/MFQ 调度与指标对比、分页地址翻译与 LRU/FIFO、资源分配图判环与银行家算法、SCAN/LOOK 磁盘寻道、信号量 P/V | 10 模块 |
| **密码学（Crypto）** | 5 | RSA 数论与扩展欧几里得模逆、AES-128 (FIPS 197) 10 轮变换与密钥扩展、DH 协商与 MITM、SHA-256 64 轮压缩与雪崩测试、古典密码与词频 | 16 模块 |
| **算法 & 数据结构（Algo）** | 3 | 选择/冒泡/快排步进统计、BST/栈队列/链地址哈希表/图 BFS&DFS、m 阶可调 B+ 树分裂与范围链表扫描 | 7 模块 |
| **编译原理（Compiler）** | 4 | Thompson NFA→子集构造 DFA 模拟、LL(1) FIRST/FOLLOW 与预测分析表、类 C 最长匹配词法扫描与符号表、递归下降 AST 与 SDT 求值 | 12 模块 |

> 另含 4 个平台共享基础模块（[`tool-data.js`](utils/tool-data.js)、[`tool-registry.js`](utils/tool-registry.js)、[`theme-tokens.js`](utils/theme-tokens.js)、[`nav-theme.js`](utils/nav-theme.js)），合计 **65 个 `utils/` 模块**。点击下方门类展开全部 25 个工具与引擎源码直链：

<details>
<summary><strong>计算机网络（8 个引擎 · 16 个核心模块）</strong></summary>

| 工具页面 | 核心交互与推导能力 | 对应纯 JS 核心引擎 |
|---|---|---|
| [子网计算器](package-tools/subnet-calc/) | IPv4/CIDR 划分、32 位二进制分段与按位 AND 动画 | [`subnet.js`](utils/subnet.js) |
| [TCP 动画机](package-tools/tcp-viz/) | 三次握手、四次挥手、滑动窗口与丢包快重传状态机 | [`tcp-states.js`](utils/tcp-states.js) |
| [TLS 动画机](package-tools/tls-viz/) | TLS 1.3 初次握手 / PSK 恢复 / MITM 告警 + ECDHE→HKDF 派生 | [`tls-handshake.js`](utils/tls-handshake.js) · [`tls-crypto.js`](utils/tls-crypto.js) · [`tls-data.js`](utils/tls-data.js) |
| [DNS 解析器](package-tools/dns-viz/) | 根→TLD→权威迭代查询、TTL 缓存命中与 CNAME 链追踪 | [`dns-resolver.js`](utils/dns-resolver.js) · [`dns-cache.js`](utils/dns-cache.js) · [`dns-data.js`](utils/dns-data.js) |
| [HTTP 解析器](package-tools/http-parser/) | 原始请求/响应报文语法拆解、完整性校验与 17 个状态码速查 | [`http-parser.js`](utils/http-parser.js) · [`http-status-codes.js`](utils/http-status-codes.js) · [`http-samples.js`](utils/http-samples.js) |
| [IP 分片可视化](package-tools/ip-fragment/) | MTU 分片 8 字节对齐计算、MF/片偏移推导与接收端重组 | [`ip-fragment.js`](utils/ip-fragment.js) · [`ip-reassemble.js`](utils/ip-reassemble.js) |
| [NAT 模拟器](package-tools/nat-viz/) | 单机外出、多机 NAPT 复用与 DNAT 端口映射实时表更新 | [`nat-engine.js`](utils/nat-engine.js) · [`nat-data.js`](utils/nat-data.js) |
| [Nginx 配置生成器](package-tools/nginx-gen/) | 静态站点 / HTTPS / 反向代理 / HTTP2 安全头 server 块生成 | [`nginx-generator.js`](utils/nginx-generator.js) |

</details>

<details>
<summary><strong>操作系统（5 个引擎 · 10 个核心模块）</strong></summary>

| 工具页面 | 核心交互与推导能力 | 对应纯 JS 核心引擎 |
|---|---|---|
| [进程调度可视化](package-tools/cpu-sched/) | FCFS / SJF / RR / 三层 MFQ 甘特图回放与相对 FCFS 指标对比 | [`scheduling.js`](utils/scheduling.js) · [`scheduling-metrics.js`](utils/scheduling-metrics.js) · [`process.js`](utils/process.js) |
| [内存分页可视化](package-tools/mem-paging/) | 十六进制逻辑地址→页号/偏移翻译、缺页中断与 LRU/FIFO 对比 | [`paging.js`](utils/paging.js) · [`page-replacement.js`](utils/page-replacement.js) |
| [死锁模拟器](package-tools/deadlock/) | 可编辑资源分配图死锁环检测 + 银行家算法 Need/Work 安全序列 | [`rag.js`](utils/rag.js) · [`bankers.js`](utils/bankers.js) |
| [磁盘调度可视化](package-tools/disk-sched/) | SCAN / C-SCAN / LOOK / C-LOOK 磁头轨迹回放与总寻道长度汇总 | [`disk-scheduling.js`](utils/disk-scheduling.js) |
| [同步互斥演示](package-tools/sync-viz/) | 生产者-消费者环形缓冲区、`full`/`empty`/`mutex` 信号量 P/V 日志 | [`producer-consumer.js`](utils/producer-consumer.js) · [`semaphore.js`](utils/semaphore.js) |

</details>

<details>
<summary><strong>密码学（5 个引擎 · 16 个核心模块）</strong></summary>

| 工具页面 | 核心交互与推导能力 | 对应纯 JS 核心引擎 |
|---|---|---|
| [RSA 演算器](package-tools/rsa-calc/) | 素数密钥生成、φ(n)、扩展欧几里得模逆与快速幂逐行推导 | [`rsa-core.js`](utils/rsa-core.js) · [`rsa-primes.js`](utils/rsa-primes.js) · [`math-utils.js`](utils/math-utils.js) |
| [AES 演示](package-tools/aes-viz/) | AES-128（内置 FIPS 197 向量）10 轮 4×4 矩阵变换 + W[0..43] 密钥扩展 | [`aes-core.js`](utils/aes-core.js) · [`aes-state.js`](utils/aes-state.js) · [`aes-key-expansion.js`](utils/aes-key-expansion.js) |
| [DH 密钥交换](package-tools/dh-viz/) | Diffie-Hellman 模幂协商、Eve 中间人替换攻击与离散对数穷举 | [`dh-core.js`](utils/dh-core.js) · [`dh-mitm.js`](utils/dh-mitm.js) |
| [SHA-256 演示](package-tools/sha256-viz/) | 64 轮消息扩展 W[t] / K[t] 与寄存器 a~h 跟踪 + 1 bit 雪崩效应测试 | [`sha256.js`](utils/sha256.js) · [`sha256-trace.js`](utils/sha256-trace.js) · [`sha256-avalanche.js`](utils/sha256-avalanche.js) · [`encoding.js`](utils/encoding.js) |
| [密码工具箱](package-tools/crypto-tools/) | 凯撒 / 维吉尼亚 / 栅栏加解密、暴力穷举与英文词频柱状对照 | [`cipher-caesar.js`](utils/cipher-caesar.js) · [`cipher-vigenere.js`](utils/cipher-vigenere.js) · [`cipher-railfence.js`](utils/cipher-railfence.js) · [`cipher-freq.js`](utils/cipher-freq.js) |

</details>

<details>
<summary><strong>算法 & 数据结构（3 个引擎 · 7 个核心模块）</strong></summary>

| 工具页面 | 核心交互与推导能力 | 对应纯 JS 核心引擎 |
|---|---|---|
| [排序可视化](package-tools/sort-viz/) | 选择 / 冒泡 / 快速排序柱状图步进回放、比较与交换次数统计 | [`sort-algorithms.js`](utils/sort-algorithms.js) |
| [数据结构可视化](package-tools/ds-viz/) | BST 增删查与四序遍历、栈队列、链地址哈希表、Canvas 2D 图 BFS/DFS | [`bst.js`](utils/bst.js) · [`hash-table.js`](utils/hash-table.js) · [`graph.js`](utils/graph.js) |
| [B+ 树可视化](package-tools/bplus-viz/) | 阶数 m（4~32）动态调节、叶子/内部节点分裂、单键与 `[lo, hi]` 范围链表扫描 | [`bplus-tree.js`](utils/bplus-tree.js) · [`bplus-node.js`](utils/bplus-node.js) · [`bplus-split.js`](utils/bplus-split.js) |

</details>

<details>
<summary><strong>编译原理（4 个引擎 · 12 个核心模块）</strong></summary>

| 工具页面 | 核心交互与推导能力 | 对应纯 JS 核心引擎 |
|---|---|---|
| [Regex→DFA](package-tools/regex-dfa/) | Thompson 法构 NFA、ε-闭包与 move 子集构造 DFA、状态转移表与串匹配 | [`regex-nfa.js`](utils/regex-nfa.js) · [`nfa-dfa.js`](utils/nfa-dfa.js) · [`dfa-simulate.js`](utils/dfa-simulate.js) |
| [LL(1) 分析器](package-tools/ll1-parser/) | CFG 文法解析、左递归检测、FIRST/FOLLOW 集、预测分析表与栈推演 | [`ll1-grammar.js`](utils/ll1-grammar.js) · [`ll1-core.js`](utils/ll1-core.js) |
| [词法分析器](package-tools/lexer-viz/) | 类 C 源码最长匹配 Token 化、语法着色、行列定位与标识符符号表 | [`lexer-engine.js`](utils/lexer-engine.js) · [`lexer-token.js`](utils/lexer-token.js) · [`lexer-symbol-table.js`](utils/lexer-symbol-table.js) · [`lexer-highlight.js`](utils/lexer-highlight.js) |
| [AST 构建器](package-tools/ast-builder/) | 算术表达式 LL(1) 递归下降建树、着色 AST 布局与自底向上 SDT 步进求值 | [`ast-parser.js`](utils/ast-parser.js) · [`ast-eval.js`](utils/ast-eval.js) · [`ast-draw.js`](utils/ast-draw.js) |

</details>

---

## 本地开发与验证

### 1. 运行自动化质量门禁

```bash
git clone https://github.com/soeasy13142/shuagefengti.git
cd shuagefengti
npm install

npm run check           # 完整门禁：ESLint + 59 引擎单测 + 静态结构契约 + 25 工具烟雾
npm run test:coverage   # 生成 utils/ 纯 JS 核心引擎覆盖率报告
npm run lint            # 单独执行 ESLint 静态检查
```

### 2. 在微信开发者工具中预览

1. 打开微信开发者工具，导入本项目根目录。
2. `project.config.json` 默认保留已发布小程序的 `appid`；外部开发者在本地调试时，可在开发者工具右侧 **详情 → 基本信息 → AppID** 切换为「测试号（`touristappid`）」即可免权限预览全部 25 个工具（无需修改本地配置文件）。
3. 如需通过 CLI / MCP / `wechatide-skill` 进行自动化调试与截图验收，请查阅 [docs/DEVTOOLS.md](docs/DEVTOOLS.md)。

---

## 文档导航、贡献与协议

| 文档 | 内容说明 |
|---|---|
| [AGENTS.md](AGENTS.md) | Coding Agent 与工程协作唯一权威规范（`CLAUDE.md` 直接引用） |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 目录分包边界、单一真源与新增 CS 工具的标准路径 |
| [docs/DESIGN.md](docs/DESIGN.md) | 浅色暖奶油 Bento / 深色暖碳纸墨双主题设计系统规范 |
| [docs/DEVTOOLS.md](docs/DEVTOOLS.md) | 微信开发者工具自动化联调与截图验收指南 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 贡献指南、代码规范与新增第 26 个 CS 引擎完整流程 |
| [CHANGELOG.md](CHANGELOG.md) | 语义化版本变更记录 |
| [SECURITY.md](SECURITY.md) | 安全架构说明（纯本地无后端 + 教学密码学引擎声明） |

欢迎提交 Issue 或 Pull Request 完善现有引擎或贡献新的 CS 可视化工具（请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)）。

本项目基于 [MIT License](LICENSE) 开源。
