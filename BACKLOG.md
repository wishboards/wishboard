# Wishboard Backlog

This document tracks feature requests, technical debt, and future improvements that are planned but not yet implemented.

## Open GitHub Issues

Enhancement and technical-debt work tracked as issues, for traceability:

### Testing & Quality

- **[#492](https://github.com/wishboards/wishboard/issues/492)** — Upgrade to TypeScript 7 once `typescript-eslint` widens its peer dependency range (`>=4.8.4 <6.1.0`), unblocking the Dependabot TS 7 bump.
- **[#531](https://github.com/wishboards/wishboard/issues/531)** — Drop Storage prototype test polyfill when JSDOM supports Node 25+ uninitialized `globalThis.localStorage` or Node 24 is retired. _(Partially completed: `jsdom` bumped to `^31.0.1`; polyfill retained pending upstream resolution or Node 24 retirement in April 2027)._
- **[#771](https://github.com/wishboards/wishboard/issues/771)** — Update `docs/` dependencies once upstream `svgo` allows `css-what >= 8.1.0` (unblocking Dependabot security updates for `css-what` in `docs/`).
- **[#795](https://github.com/wishboards/wishboard/issues/795)** — Hold `jsdom` <31.3 until a Vitest release after 5.1.2 ships the jsdom 31.3 Blob fix (vitest-dev/vitest#12353); Dependabot ignores `jsdom >=31.3.0` meanwhile.
- **[#773](https://github.com/wishboards/wishboard/issues/773)** — Update `minimatch` (`eslint` / `@stryker-mutator/core`) once upstream `@stryker-mutator/core` allows `minimatch >= 11.0.8`.

### Operations

- **[#805](https://github.com/wishboards/wishboard/issues/805)** — Serverless status dashboard + alarming for all deployments (Wishboard + Paperless), ≤$0.50/mo; prototype checker live-verified 2026-12-25.

### Dormant Spikes

- **[#751](https://github.com/wishboards/wishboard/issues/751)** — Public-mode content guardrails, only if a public adult/lifestyle board returns; mooted for the current convention demo.
