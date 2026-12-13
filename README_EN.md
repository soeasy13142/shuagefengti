# Brush Up Questions (`刷个冯题`)

[中文](README.md)

A WeChat Mini Program computer science education toolkit: Markdown-based quiz + 25 interactive teaching tools covering computer networks, operating systems, cryptography, algorithms & data structures, and compiler theory.

All data is local. No backend, no account — every question you import, every record you make, lives in your phone.

## Features (25 Computer Science Education Tools)

### Quiz Core

| Module | Description |
|---|---|
| Quiz | MVP. Markdown import, 5 question types, practice/exam modes, auto wrong-question capture |
| Learning Dashboard | Cumulative stats, question-type radar, 7-day trend, rule-based suggestions |

### Computer Networks (8)

| Tool | Description |
|---|---|
| Subnet Calculator | IP/CIDR + 32-bit binary visualization + AND animation |
| TCP State Machine | Interactive TCP FSM with handshake/teardown animation |
| TLS Visualizer | TLS 1.3 handshake step-by-step animation, ECDHE→HKDF key derivation |
| DNS Resolver | Domain resolution simulation, recursive/iterative queries, cache & CNAME tracing |
| HTTP Parser | HTTP request/response message parsing, 16 core status code reference |
| IP Fragment Visualizer | MTU fragmentation animation with 8-byte offset alignment |
| NAT Simulator | SNAT/DNAT multi-scenario simulation, real-time NAT mapping table |
| Nginx Config Generator | Form-based nginx server block configuration generator |

### Operating Systems (5)

| Tool | Description |
|---|---|
| CPU Scheduling Visualizer | FCFS/SJF/RR/MFQ with Gantt chart replay and multi-metric comparison |
| Memory Paging Visualizer | Logical-to-physical address translation, LRU/FIFO page replacement |
| Deadlock Simulator | Resource allocation graph editor + Banker's Algorithm safety check |
| Disk Scheduling Visualizer | SCAN/C-SCAN/LOOK/C-LOOK head movement animation |
| Sync Visualization | Producer-consumer problem, semaphore P/V operation visualization |

### Cryptography (5)

| Tool | Description |
|---|---|
| RSA Calculator | Key generation → encryption/decryption, extended Euclidean algorithm derivation |
| AES Visualizer | 128-bit 10-round encryption, SubBytes→ShiftRows→MixColumns→AddRoundKey |
| DH Key Exchange | Diffie-Hellman protocol visualization with MITM attack simulation |
| SHA-256 Visualizer | Full 64-round compression function, avalanche effect comparison |
| Crypto Toolbox | Caesar/Vigenère/Rail Fence cipher encrypt/decrypt/crack + frequency analysis |

### Algorithms & Data Structures (3)

| Tool | Description |
|---|---|
| Sorting Visualization | Selection/bubble/quick sort with step-by-step replay, adjustable speed |
| Data Structure Viz | BST, stack/queue, hash table, graph BFS/DFS |
| B+ Tree Visualizer | Adjustable order m, node split/merge, range query path highlighting |

### Compiler Theory (4)

| Tool | Description |
|---|---|
| Regex→DFA | Thompson construction NFA → subset construction DFA, DFA simulation |
| LL(1) Parser | FIRST/FOLLOW set calculation, predictive parsing table, string analysis replay |
| Lexer Visualizer | Character-by-character tokenization, longest match rule, symbol table construction |
| AST Builder | Recursive descent parsing → abstract syntax tree → SDT evaluation |

## Design

Uses a **Light Bento / Dark Editorial** dual-theme system following system dark mode (`utils/theme-tokens.js` → `styles/tokens.wxss`), with zero shadows and semantic CSS tokens. See [docs/DESIGN.md](docs/DESIGN.md).

## Tech Stack

- WeChat Mini Program native (WXML + WXSS + JS)
- Local storage only (`wx.setStorageSync`)
- Markdown parsing: hand-written regex (no third-party library)
- Quality gate: ESLint + MiniProgram static audit + Jest (69 suites / 1095 tests)

## Quick Start

```bash
npm install
npm run check   # ESLint + static audit + full test suite
```

Open the project root in WeChat DevTools. To import questions: tap "Start Quiz" → "Import" → choose a Markdown file (see `tests/fixtures/test-questions.md` for format).

## Project Structure

```text
├── app.{js,json,wxss}           Entry and global config (plus theme.json)
├── pages/                       10 main-package core pages (home, quiz flow, dashboard, all tools)
├── package-tools/               25 CS educational tools (unified subpackage)
├── components/                  5 shared components
├── styles/                      Global semantic tokens & shared tool styles
├── utils/                       70 pure JS modules (algorithms, registry, storage, theme)
├── tests/                       Jest unit tests + 25-tool smoke suite (69 suites / 1095 tests)
├── scripts/                     Static audit gate, review shard generator, DevTools MCP
└── docs/                        Architecture, design, review, and DevTools docs
```

## Documentation

| Document | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Authoritative Coding Agent guidelines (`CLAUDE.md` imports this) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Package boundaries, data flows, storage keys, adding tools |
| [docs/DESIGN.md](docs/DESIGN.md) | Dual-theme design system (Light Bento / Dark Editorial) |
| [docs/REVIEW.md](docs/REVIEW.md) | 3-layer code review system for 25 tools |
| [docs/DEVTOOLS.md](docs/DEVTOOLS.md) | WeChat DevTools debugging (MCP / `wechatide-skill` / CLI) |
| [docs/plans/](docs/plans/) | Implementation plans |

## Repository Notes

Files kept only locally (in `.gitignore`):

- `TCP.pdf` — Network protocol reference (3 MB binary)
- `idea.md` — Personal scratchpad

Archived/legacy documents live in [docs/archive/](docs/archive/).
