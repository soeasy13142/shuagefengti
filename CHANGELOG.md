# Changelog

All notable changes to **刷个冯题（ShuageFengti · CS Visual Lab）** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Historical engineering logs are archived in [docs/changelog.md](docs/changelog.md).

---

## [Unreleased]

### Added
- Dual-theme SVG Hero Banner (`docs/assets/banner-light.svg` / `banner-dark.svg`) matched to `utils/theme-tokens.js` tokens, plus 7 live WeChat DevTools showcase screenshots.
- Portfolio-grade bilingual documentation (`README.md` & `README_EN.md`) featuring Mermaid architecture diagrams, engineering benchmarks, and live Mini Program QR code.
- Open-source repository infrastructure: `LICENSE` (MIT), GitHub Actions CI (`.github/workflows/ci.yml`), `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, Issue forms, and PR template.
- `packOptions.ignore` exclusions in `project.config.json` to keep documentation, test suites, and CI files outside the compiled Mini Program bundle.

---

## [1.2.0] - 2026-12-16

### Changed
- **Focused Product Architecture**: Removed the legacy Markdown quiz module (`refactor/remove-quiz`) to focus exclusively on 25 pure-local interactive CS engines across 5 domains (Computer Networks, Operating Systems, Cryptography, Algorithms & Data Structures, Compiler Theory).
- **Warm Charcoal Dark Mode Redesign**: Rebuilt dark mode tokens around a warm charcoal paper-and-ink palette (`#161513` / `#eeeae2` / `#dc8668`) with WCAG AA automated contrast verification (`tests/utils/contrast.test.js`) and `navThemeBehavior` fallback across all 27 pages.
- **Cross-Platform Brand Typography**: Unified home screen brand typography across iOS and Android runtimes.
- **Copy Humanization**: Rewrote tool descriptions, onboarding modals, and in-tool hints across all 25 engines for clarity and conciseness.

### Fixed
- Comprehensive 25-tool quality remediation covering visual overflow, v2 button clipping, Canvas 2D upgrades (`ds-viz`), arrow geometry (`compiler`), and dark mode contrast across all 5 domains.
- Tightened static structural contract tests (`tests/miniapp-contracts.test.js`) and unified 25-tool lifecycle smoke tests (`tests/pages/all-tools-smoke.test.js`), reaching **64 test suites / 1,104 passing tests**.

---

## [1.1.0] - 2026-07-21

### Added
- Unified `package-tools/` subpackage architecture separating core navigation pages from interactive CS tools to stay well under WeChat's 2 MB package budget.
- Expanded CS tool suite across networking, operating systems, cryptography, algorithms, and compilers with pure JS engine separation under `utils/`.

### Changed
- Added dynamic `require()` lazy loading and asynchronous local storage helpers to optimize startup performance.

---

## [1.0.0] - 2026-07-21

### Added
- First stable release of the WeChat Mini Program featuring interactive networking, OS, cryptography, algorithm, and compiler visualizers with native WXML/WXSS rendering and zero third-party runtime dependencies.
- Added Nginx server block configuration generator with SSL/TLS hardening presets (`ssl_ciphers`, port 80 + SSL redirect, custom ports, `proxy_pass` auto-prefix).

---

## [0.5.0] - 2026-06-13

### Added
- Initial 5-section home page redesign backed by centralized tool registry (`utils/tool-data.js` & `utils/tool-registry.js`).
