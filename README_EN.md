<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg" />
  <img alt="ShuageFengti · CS Visual Lab" src="docs/assets/banner-light.svg" width="100%" />
</picture>

<br />

# ShuageFengti · CS Visual Lab

**Zero-Dependency Interactive Computer Science Algorithm & Protocol Engines for Native WeChat Mini Program**

[简体中文](README.md) · English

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

**ShuageFengti (`刷个冯题`)** is a production-shipped, pure-native WeChat Mini Program (WXML + WXSS + JS) housing **25 interactive computer science engines** across Computer Networks, Operating Systems, Cryptography, Algorithms & Data Structures, and Compiler Theory.

Engineered around strict modularity and determinism: **65 headless CommonJS algorithm modules (`utils/`) are fully decoupled from the Mini Program view layer**, enabling millisecond-level verification in Node.js; **zero third-party runtime dependencies and zero backend services** keep all 25 visualizers inside a **716.5 KB** subpackage, safeguarded by a **single-source-of-truth dual-theme system (WCAG AA)** and a **4-tier automated quality gate (64 suites / 1,104 passing tests, 96.4% line coverage)**.

---

## Live Mini Program (Shipped on WeChat)

<table>
  <tr>
    <td width="168" align="center">
      <img src="docs/assets/miniprogram-qrcode.jpg" alt="ShuageFengti WeChat Mini Program QR Code" width="144" />
    </td>
    <td>
      <strong>Scan with WeChat or search <code>刷个冯题</code> in WeChat Mini Programs</strong><br /><br />
      <ul>
        <li><strong>Live in production</strong>: Filed and published on WeChat with zero login wall and zero ads</li>
        <li><strong>100% on-device execution</strong>: Protocol simulations, AES matrices, automaton constructions, and B+ tree splits run entirely locally</li>
        <li><strong>Adaptive dual theme</strong>: Follows system appearance seamlessly across Warm Cream Bento (Light) and Warm Charcoal Editorial (Dark)</li>
      </ul>
    </td>
  </tr>
</table>

---

## Visual Showcase

### Dual-Theme Design System (Warm Cream Bento vs. Warm Charcoal Editorial)

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/preview-home-light.jpg" alt="Light Mode Warm Cream Bento Home" width="260" /><br />
      <sub><strong>Light · Warm Cream Bento</strong> (<code>#faf9f5</code> / <code>#cc785c</code>)</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/preview-home-dark.jpg" alt="Dark Mode Warm Charcoal Home" width="260" /><br />
      <sub><strong>Dark · Warm Charcoal</strong> (<code>#161513</code> / <code>#dc8668</code> · WCAG AA)</sub>
    </td>
  </tr>
</table>
</div>

### Five-Domain Flagship Engines (Live Simulator Captures)

<div align="center">
<table>
  <tr>
    <td align="center" width="20%">
      <img src="docs/assets/preview-tcp-viz.jpg" alt="TCP State Machine Visualizer" width="165" /><br />
      <sub><strong>Networking</strong><br />TCP FSM &amp; Handshake</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-cpu-sched.jpg" alt="CPU Scheduling Gantt Visualizer" width="165" /><br />
      <sub><strong>Operating Systems</strong><br />RR/MFQ Gantt Replay</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-aes-viz.jpg" alt="AES-128 Round Transformation Visualizer" width="165" /><br />
      <sub><strong>Cryptography</strong><br />AES-128 4×4 State</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-bplus-viz.jpg" alt="B+ Tree Split & Range Query Visualizer" width="165" /><br />
      <sub><strong>Algorithms &amp; DS</strong><br />B+ Tree Split &amp; Range</sub>
    </td>
    <td align="center" width="20%">
      <img src="docs/assets/preview-regex-dfa.jpg" alt="Regex to NFA/DFA Automaton Visualizer" width="165" /><br />
      <sub><strong>Compiler Theory</strong><br />Thompson NFA→DFA</sub>
    </td>
  </tr>
</table>
</div>

---

## Engineering Highlights & Measured Benchmarks

| Engineering Metric | Measured Result | Enforcement & Guardrail |
|---|---|---|
| **Runtime Dependencies** | **0** | No ECharts, icon fonts, or external UI kits; `node_modules` is dev-only (lint & test) |
| **Bundle Payload** | **453.1 KB** main / **716.5 KB** subpkg | 22.1% / 35.0% of WeChat's 2 MB cap; contract test enforces 1.9 MB hard ceiling; `packOptions.ignore` strips docs/tests |
| **Headless Core Size** | **65** pure-JS modules (`utils/`) | Zero `wx.*` coupling; deterministic step-frame generators across **53,000+** lines of code & tests |
| **Core Test Coverage** | **96.4%** lines · **99.45%** funcs · **95.08%** stmts | Measured via `npm run test:coverage` across 59 pure-engine unit suites |
| **Quality Gate Speed** | **64 suites / 1,104 tests** (~1.1s) | `npm run check` runs ESLint + unit tests + static structural contracts + 25-tool lifecycle smoke |
| **Accessibility** | **WCAG AA (≥ 4.5:1)** | Automated dark-mode contrast checks (`contrast.test.js`) & JS↔WXSS token sync (`tokens.wxss.test.js`) |

### Key Architectural Decisions

1. **Headless Pure-JS Engine Separation**
   Every core engine (FIPS 197 AES-128 round state, Thompson NFA & subset-construction DFA, LL(1) FIRST/FOLLOW solver, variable-order B+ tree splitting, Banker's algorithm safety sequences, TCP/TLS state machines) lives under `utils/` as side-effect-free pure functions returning deterministic trace frames. Pages in `package-tools/` act purely as thin reactive view projections.
2. **Zero-Dependency Native Visualization**
   To respect WeChat Mini Program's strict 2 MB package budget and cold-start latency, all trees, Gantt timelines, protocol sequence diagrams, state graphs, and 4×4 byte grids are rendered using native WXML/WXSS primitives and Canvas 2D — zero charting framework overhead.
3. **Single Source of Truth (SSOT) Against Drift**
   - **Routing & Metadata**: `app.json` and `utils/tool-data.js` (queried via `utils/tool-registry.js`) are statically verified against the filesystem to eliminate dead routes or orphan pages.
   - **Dual-Theme Tokens**: `utils/theme-tokens.js` is the sole color authority feeding `styles/tokens.wxss` and `theme.json`, backed by `navThemeBehavior` (`utils/nav-theme.js`) across all 27 pages, zero `box-shadow`, and `1px hairline` depth hierarchy.
4. **4-Tier Automated Quality Gate (`npm run check`)**
   - **L1 Static Lint**: ESLint 10 configured with separate Mini Program, Node, and Jest global environments (`no-var`, `no-console` except `warn`/`error`).
   - **L2 Pure-Engine Unit Tests**: 59 suites under `tests/utils/` validating mathematical correctness, standard test vectors (e.g., FIPS 197), and edge cases.
   - **L3 Static Structural Contracts** ([`tests/miniapp-contracts.test.js`](tests/miniapp-contracts.test.js)): Deterministic checks for route/registry/filesystem alignment, 1.9 MB budget caps, mandatory `navThemeBehavior`, timer cleanup in `onUnload`/`detached`, WXML handler resolution, and relative `require()` / `@import` validity.
   - **L4 Unified 25-Tool Smoke Suite** ([`tests/pages/all-tools-smoke.test.js`](tests/pages/all-tools-smoke.test.js)): Mounts and unloads every single tool page against [`tests/__mocks__/wx.js`](tests/__mocks__/wx.js) to catch runtime lifecycle regressions.
5. **Spec-Driven, AI-Native Engineering Workflow**
   Governed by a single authoritative engineering specification ([`AGENTS.md`](AGENTS.md)) with progressive-disclosure docs (`docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/DEVTOOLS.md`), domain-sharded code review protocols, and automated DevTools verification via `miniprogram-automator` / `wechatide-skill`.

---

## System Architecture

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

### Repository Boundaries

| Directory | Responsibility | Architectural Invariant |
|---|---|---|
| [`pages/`](pages/) | 2 main-package navigation pages (`index`, `tools-all`) | Navigation shell only; zero interactive tools |
| [`package-tools/`](package-tools/) | All 25 interactive CS engines (unified subpackage) | Isolated under WeChat 2 MB subpackage limit (≤ 1.9 MB gate) |
| [`utils/`](utils/) | 65 pure-JS engines, tool registry, and theme tokens | CommonJS pure functions; zero `wx.*` dependency (except `nav-theme.js`) |
| [`components/`](components/) | 4 shared UI components (`intro-modal`, `tool-help-panel`, `inline-collapse`, `quick-tip-bubble`) | Semantic CSS token styling only |
| [`styles/`](styles/) | Global CSS tokens (`tokens.wxss`) and shared tool styles | Verified against `utils/theme-tokens.js` on every test run |
| [`tests/`](tests/) | 59 unit suites + structural contracts + 25-tool smoke + `wx` API mock | 64 suites / 1,104 passing tests |
| [`scripts/`](scripts/) & [`.github/`](.github/) | DevTools automation scripts, GitHub Actions CI, Issue/PR templates | Excluded from Mini Program builds via `project.config.json` |

---

## 25 Interactive CS Engines & Source Mapping

### Five-Domain Overview

| CS Domain | Tools | Core Algorithms & Specifications | Pure-JS Core |
|---|---:|---|---:|
| **Computer Networks** | 8 | IPv4/CIDR bitwise math, TCP FSM & fast retransmit, TLS 1.3 (ECDHE/HKDF), DNS recursion/iteration, HTTP parser, IPv4 MTU fragmentation/reassembly, SNAT/NAPT/DNAT, Nginx generator | 16 modules |
| **Operating Systems** | 5 | FCFS/SJF/RR/MFQ scheduling & metrics delta, virtual memory paging & LRU/FIFO, RAG cycle detection & Banker's algorithm, SCAN/LOOK disk seeking, P/V semaphores | 10 modules |
| **Cryptography** | 5 | RSA number theory & extended Euclidean inverse, AES-128 (FIPS 197) 10-round cipher & key schedule, DH key exchange + MITM, SHA-256 64-round compression & avalanche, classical ciphers | 16 modules |
| **Algorithms & DS** | 3 | Selection/bubble/quick sort trace, BST / stack / queue / chaining hash table / Canvas 2D BFS & DFS, order-m B+ tree splits & leaf-chain range scan | 7 modules |
| **Compiler Theory** | 4 | Thompson NFA → subset-construction DFA simulation, LL(1) FIRST/FOLLOW & predictive table, C-like longest-match lexer & symbol table, recursive-descent AST & SDT evaluation | 12 modules |

> Plus 4 shared platform modules ([`tool-data.js`](utils/tool-data.js), [`tool-registry.js`](utils/tool-registry.js), [`theme-tokens.js`](utils/theme-tokens.js), [`nav-theme.js`](utils/nav-theme.js)), totaling **65 `utils/` modules**. Expand any domain below to inspect direct links to both page and pure-JS engine sources:

<details>
<summary><strong>Computer Networks (8 Engines · 16 Core Modules)</strong></summary>

| Tool Page | Interactive Capabilities | Pure-JS Core Engines |
|---|---|---|
| [Subnet Calculator](package-tools/subnet-calc/) | IPv4/CIDR subnetting, 32-bit binary breakdown & bitwise AND animation | [`subnet.js`](utils/subnet.js) |
| [TCP State Machine](package-tools/tcp-viz/) | 3-way handshake, 4-way teardown, sliding window & fast retransmit | [`tcp-states.js`](utils/tcp-states.js) |
| [TLS 1.3 Visualizer](package-tools/tls-viz/) | Full 1-RTT handshake, PSK resumption, MITM alert & ECDHE→HKDF derivation | [`tls-handshake.js`](utils/tls-handshake.js) · [`tls-crypto.js`](utils/tls-crypto.js) · [`tls-data.js`](utils/tls-data.js) |
| [DNS Resolver](package-tools/dns-viz/) | Root → TLD → authoritative iterative trace, TTL cache & CNAME chains | [`dns-resolver.js`](utils/dns-resolver.js) · [`dns-cache.js`](utils/dns-cache.js) · [`dns-data.js`](utils/dns-data.js) |
| [HTTP Parser](package-tools/http-parser/) | Raw request/response dissection, header lint & 17 status code reference | [`http-parser.js`](utils/http-parser.js) · [`http-status-codes.js`](utils/http-status-codes.js) · [`http-samples.js`](utils/http-samples.js) |
| [IP Fragment Visualizer](package-tools/ip-fragment/) | MTU fragmentation with 8-byte alignment, MF/offset math & reassembly | [`ip-fragment.js`](utils/ip-fragment.js) · [`ip-reassemble.js`](utils/ip-reassemble.js) |
| [NAT Simulator](package-tools/nat-viz/) | Outbound SNAT, multi-host NAPT port multiplexing & DNAT port forwarding | [`nat-engine.js`](utils/nat-engine.js) · [`nat-data.js`](utils/nat-data.js) |
| [Nginx Config Generator](package-tools/nginx-gen/) | Static site, TLS/HTTPS, reverse proxy & HTTP/2 server block builder | [`nginx-generator.js`](utils/nginx-generator.js) |

</details>

<details>
<summary><strong>Operating Systems (5 Engines · 10 Core Modules)</strong></summary>

| Tool Page | Interactive Capabilities | Pure-JS Core Engines |
|---|---|---|
| [CPU Scheduling](package-tools/cpu-sched/) | FCFS / SJF / RR / 3-level MFQ Gantt replay & delta metrics vs. FCFS | [`scheduling.js`](utils/scheduling.js) · [`scheduling-metrics.js`](utils/scheduling-metrics.js) · [`process.js`](utils/process.js) |
| [Memory Paging](package-tools/mem-paging/) | Hex logical-to-physical translation, page faults & LRU vs. FIFO | [`paging.js`](utils/paging.js) · [`page-replacement.js`](utils/page-replacement.js) |
| [Deadlock Simulator](package-tools/deadlock/) | Editable resource allocation graph cycle detector + Banker's algorithm | [`rag.js`](utils/rag.js) · [`bankers.js`](utils/bankers.js) |
| [Disk Scheduling](package-tools/disk-sched/) | SCAN / C-SCAN / LOOK / C-LOOK head trajectories & seek comparison | [`disk-scheduling.js`](utils/disk-scheduling.js) |
| [Sync & Mutex Viz](package-tools/sync-viz/) | Producer-consumer ring buffer with `full`/`empty`/`mutex` P/V trace | [`producer-consumer.js`](utils/producer-consumer.js) · [`semaphore.js`](utils/semaphore.js) |

</details>

<details>
<summary><strong>Cryptography (5 Engines · 16 Core Modules)</strong></summary>

| Tool Page | Interactive Capabilities | Pure-JS Core Engines |
|---|---|---|
| [RSA Calculator](package-tools/rsa-calc/) | Prime keygen, φ(n), extended Euclidean modular inverse & fast mod-pow | [`rsa-core.js`](utils/rsa-core.js) · [`rsa-primes.js`](utils/rsa-primes.js) · [`math-utils.js`](utils/math-utils.js) |
| [AES-128 Visualizer](package-tools/aes-viz/) | FIPS 197 test vector, 10-round 4×4 state matrix & W[0..43] key expansion | [`aes-core.js`](utils/aes-core.js) · [`aes-state.js`](utils/aes-state.js) · [`aes-key-expansion.js`](utils/aes-key-expansion.js) |
| [DH Key Exchange](package-tools/dh-viz/) | Diffie-Hellman negotiation, Eve MITM attack & discrete log brute-force | [`dh-core.js`](utils/dh-core.js) · [`dh-mitm.js`](utils/dh-mitm.js) |
| [SHA-256 Visualizer](package-tools/sha256-viz/) | 64-round message schedule W[t], registers a–h & 1-bit avalanche test | [`sha256.js`](utils/sha256.js) · [`sha256-trace.js`](utils/sha256-trace.js) · [`sha256-avalanche.js`](utils/sha256-avalanche.js) · [`encoding.js`](utils/encoding.js) |
| [Crypto Toolbox](package-tools/crypto-tools/) | Caesar, Vigenère & Rail Fence ciphers + brute-force & frequency analysis | [`cipher-caesar.js`](utils/cipher-caesar.js) · [`cipher-vigenere.js`](utils/cipher-vigenere.js) · [`cipher-railfence.js`](utils/cipher-railfence.js) · [`cipher-freq.js`](utils/cipher-freq.js) |

</details>

<details>
<summary><strong>Algorithms &amp; Data Structures (3 Engines · 7 Core Modules)</strong></summary>

| Tool Page | Interactive Capabilities | Pure-JS Core Engines |
|---|---|---|
| [Sorting Visualizer](package-tools/sort-viz/) | Selection, bubble & quick sort step replay with comparison/swap counters | [`sort-algorithms.js`](utils/sort-algorithms.js) |
| [Data Structure Viz](package-tools/ds-viz/) | BST CRUD & 4 traversals, stack/queue, chaining hash table, Canvas 2D BFS/DFS | [`bst.js`](utils/bst.js) · [`hash-table.js`](utils/hash-table.js) · [`graph.js`](utils/graph.js) |
| [B+ Tree Visualizer](package-tools/bplus-viz/) | Adjustable order m (4–32), leaf/internal splits & `[lo, hi]` leaf-chain scan | [`bplus-tree.js`](utils/bplus-tree.js) · [`bplus-node.js`](utils/bplus-node.js) · [`bplus-split.js`](utils/bplus-split.js) |

</details>

<details>
<summary><strong>Compiler Theory (4 Engines · 12 Core Modules)</strong></summary>

| Tool Page | Interactive Capabilities | Pure-JS Core Engines |
|---|---|---|
| [Regex → DFA](package-tools/regex-dfa/) | Thompson NFA, ε-closure/move subset construction, DFA table & simulation | [`regex-nfa.js`](utils/regex-nfa.js) · [`nfa-dfa.js`](utils/nfa-dfa.js) · [`dfa-simulate.js`](utils/dfa-simulate.js) |
| [LL(1) Parser](package-tools/ll1-parser/) | CFG left-recursion check, FIRST/FOLLOW sets, parsing table & stack trace | [`ll1-grammar.js`](utils/ll1-grammar.js) · [`ll1-core.js`](utils/ll1-core.js) |
| [Lexer Visualizer](package-tools/lexer-viz/) | C-like longest-match tokenization, syntax coloring & identifier symbol table | [`lexer-engine.js`](utils/lexer-engine.js) · [`lexer-token.js`](utils/lexer-token.js) · [`lexer-symbol-table.js`](utils/lexer-symbol-table.js) · [`lexer-highlight.js`](utils/lexer-highlight.js) |
| [AST Builder](package-tools/ast-builder/) | LL(1) recursive-descent parsing, colored AST layout & bottom-up SDT eval | [`ast-parser.js`](utils/ast-parser.js) · [`ast-eval.js`](utils/ast-eval.js) · [`ast-draw.js`](utils/ast-draw.js) |

</details>

---

## Local Development & Verification

### 1. Run the Automated Quality Gate

```bash
git clone https://github.com/soeasy13142/shuagefengti.git
cd shuagefengti
npm install

npm run check           # Full gate: ESLint + 59 unit suites + structural contracts + 25-tool smoke
npm run test:coverage   # Coverage report for pure-JS engines under utils/
npm run lint            # ESLint static checks only
```

### 2. Preview in WeChat DevTools

1. Open WeChat DevTools and import the repository root.
2. `project.config.json` keeps the maintainer's published `appid`. External contributors can switch to a test account (`touristappid`) via **Details → Basic Info → AppID** in WeChat DevTools to preview all 25 engines locally without modifying tracked config files.
3. For automated simulator debugging and screenshot capture via CLI / MCP / `wechatide-skill`, see [docs/DEVTOOLS.md](docs/DEVTOOLS.md).

---

## Documentation, Contributing & License

| Document | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Authoritative engineering & AI-agent workflow spec (`CLAUDE.md` imports this) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Package boundaries, SSOT contracts, and standard path for adding new tools |
| [docs/DESIGN.md](docs/DESIGN.md) | Light Bento / Dark Warm Charcoal dual-theme token specification |
| [docs/DEVTOOLS.md](docs/DEVTOOLS.md) | WeChat DevTools automated debugging & visual verification guide |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribution workflow, standards, and guide for adding a 26th CS engine |
| [CHANGELOG.md](CHANGELOG.md) | Semantic release history |
| [SECURITY.md](SECURITY.md) | Local-only threat model and educational cryptography disclaimer |

Issues and Pull Requests are welcome — please check [CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes.

Released under the [MIT License](LICENSE).
