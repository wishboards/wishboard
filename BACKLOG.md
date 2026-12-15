# Wishboard Backlog

This document tracks feature requests, technical debt, and future improvements that are planned but not yet implemented.

## Open GitHub Issues

Enhancement and technical-debt work tracked as issues, for traceability:

### Testing & Quality

- **[#492](https://github.com/wishboards/wishboard/issues/492)** — Upgrade to TypeScript 7 once `typescript-eslint` widens its peer dependency range (`>=4.8.4 <6.1.0`), unblocking the Dependabot TS 7 bump.
- **[#531](https://github.com/wishboards/wishboard/issues/531)** — Drop Storage prototype test polyfill when JSDOM supports Node 25+ uninitialized `globalThis.localStorage` or Node 24 is retired. _(Partially completed: `jsdom` bumped to `^31.0.1`; polyfill retained pending upstream resolution or Node 24 retirement in April 2027)._

### Peer Review 2026-11-29 — Website (`wishboards.app` repo)

- **[wishboards.app#45](https://github.com/wishboards/wishboards.app/issues/45)** — Claims accuracy: site says MIT and $0 — state the deliberate licensing split (core CC BY-NC 4.0; website content All Rights Reserved) and the real $0.52 cost.
- **[wishboards.app#46](https://github.com/wishboards/wishboards.app/issues/46)** — Epic: Website correctness & polish pass (header overlap, broken Storybook link, footer, duplication).
- **[wishboards.app#47](https://github.com/wishboards/wishboards.app/issues/47)** — Public lifestyle demo: content notice and a moderation/pruning policy for the live board.
