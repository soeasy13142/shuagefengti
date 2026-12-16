# Security Policy

## Architecture & Threat Model

**刷个冯题（ShuageFengti · CS Visual Lab）** runs 100% locally inside the WeChat Mini Program client:

- **No backend server or cloud database**: all computations execute on-device in pure JavaScript.
- **No user accounts or telemetry**: only minimal UI preferences (card display mode and onboarding flags) are stored in local `wx.setStorageSync`.
- **Zero third-party runtime dependencies**: `node_modules` contains development-only tooling (`eslint`, `jest`, `prettier`, `miniprogram-automator`).

> **Note on Cryptography Visualizers**: The RSA, AES-128, Diffie-Hellman, SHA-256, and classical cipher engines under `utils/` are designed exclusively for **educational step-by-step inspection** (including small-prime demonstrations and intentionally vulnerable MITM scenarios). They are not constant-time implementations and must not be used for production cryptographic security.

## Reporting a Vulnerability

If you discover a security concern (such as an unsafe regex, parser crash / DoS vector on crafted input, or dependency vulnerability in dev tooling):

1. Open a private security advisory via GitHub **Security → Advisories → Report a vulnerability**, or
2. If the issue is non-sensitive, file a standard GitHub Issue with minimal reproduction steps.

Maintainers aim to acknowledge reports within 7 days.
