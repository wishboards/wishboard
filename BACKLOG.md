# Wishboard Backlog

This document tracks feature requests, technical debt, and future improvements that are planned but not yet implemented.

## Open GitHub Issues

Enhancement and technical-debt work tracked as issues, for traceability:

### Testing & Quality

- **[#492](https://github.com/wishboards/wishboard/issues/492)** — Upgrade to TypeScript 7 once `typescript-eslint` widens its peer dependency range (`>=4.8.4 <6.1.0`), unblocking the Dependabot TS 7 bump.
- **[#531](https://github.com/wishboards/wishboard/issues/531)** — Drop Storage prototype test polyfill when JSDOM supports Node 25+ uninitialized `globalThis.localStorage` or Node 24 is retired. _(Partially completed: `jsdom` bumped to `^31.0.1`; polyfill retained pending upstream resolution or Node 24 retirement in April 2027)._
- **[#727](https://github.com/wishboards/wishboard/issues/727)** — ADR-0013 e2e provenance: headers landed (PR #746); remaining producer coverage, CI backdoor budget, and consumer-only labelling. _(Reopened 2026-12-16 after follow-through audit.)_

### Governance & AI

- **[#748](https://github.com/wishboards/wishboard/issues/748)** — No production producer generates `rule` proposals; the governance rule lane has no organic feed. Blocks #682's live `validateRuleset` 422 check.

### UI & Mobile

- **[#749](https://github.com/wishboards/wishboard/issues/749)** — Migrate remaining native `confirm()` call sites in four admin sections to `ConfirmDialog` (residual from #709).
- **[#750](https://github.com/wishboards/wishboard/issues/750)** — Enforce a CI payload budget and finish the theme-token audit (residual from #710).

### Dormant Spikes

- **[#751](https://github.com/wishboards/wishboard/issues/751)** — Public-mode content guardrails, only if a public adult/lifestyle board returns; mooted for the current convention demo.
