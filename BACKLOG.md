# Wishboard Backlog

This document tracks feature requests, technical debt, and future improvements that are planned but not yet implemented.

## Open GitHub Issues

Enhancement and technical-debt work tracked as issues, for traceability:

### Testing & Quality

- **[#492](https://github.com/wishboards/wishboard/issues/492)** — Upgrade to TypeScript 7 once `typescript-eslint` widens its peer dependency range (`>=4.8.4 <6.1.0`), unblocking the Dependabot TS 7 bump.
- **[#531](https://github.com/wishboards/wishboard/issues/531)** — Drop Storage prototype test polyfill when JSDOM supports Node 25+ uninitialized `globalThis.localStorage` or Node 24 is retired. _(Partially completed: `jsdom` bumped to `^31.0.1`; polyfill retained pending upstream resolution or Node 24 retirement in April 2027)._

### Peer Review 2026-11-29 — UX, Mobile & Website

Findings from the 2026-11-29 peer review of the app and website, filed as active, accepted work. Epics carry phased child issues, linked from the epic bodies.

#### Epics

- **[#698](https://github.com/wishboards/wishboard/issues/698)** — Epic: Aggregate Wishmail inbox — one place for all of a user's Wishmail.
  - [#701](https://github.com/wishboards/wishboard/issues/701) — Phase 1 (bug): Mobile Inbox tab dead-ends with "No wish ID provided."
- **[#699](https://github.com/wishboards/wishboard/issues/699)** — Epic: Search discoverability & board freshness.
  - [#702](https://github.com/wishboards/wishboard/issues/702) — Phase 1: Search empty states, labelled browse-all, and result counts.
  - [#703](https://github.com/wishboards/wishboard/issues/703) — Phase 2: Search/browse cannot reach wishes beyond the newest 50.
  - [#704](https://github.com/wishboards/wishboard/issues/704) — Phase 3: Wish lifecycle — expiry, renewal, and pruning of stale wishes.
- **[#700](https://github.com/wishboards/wishboard/issues/700)** — Epic: Enter-a-Wish simplification & success-state hardening.
  - [#705](https://github.com/wishboards/wishboard/issues/705) — Phase 1: Wish textarea has no character counter against the hard 500-character limit.
  - [#706](https://github.com/wishboards/wishboard/issues/706) — Phase 1: Anonymous success panel — copy/save tools and an explicit lose-it warning.
  - [#707](https://github.com/wishboards/wishboard/issues/707) — Phase 2: Progressive disclosure and plain-language labels.
- **[#722](https://github.com/wishboards/wishboard/issues/722)** — Epic: Mobile-first companion UX, navigation parity & surface polish.
  - [#708](https://github.com/wishboards/wishboard/issues/708) — Navigation parity: Big Screen & About are unreachable from the mobile tab bar.
  - [#709](https://github.com/wishboards/wishboard/issues/709) — Replace native `confirm()`/`alert()` in attendee-facing flows.
  - [#710](https://github.com/wishboards/wishboard/issues/710) — Mobile-first consistency: breakpoint patchwork, unfinished theme tokens, payload budget.
  - [#713](https://github.com/wishboards/wishboard/issues/713) — Home page does no work: no board preview, wish count, or event identity.
- **[#723](https://github.com/wishboards/wishboard/issues/723)** — Epic: Event-profile isolation, fail-closed onboarding & attendee trust.
  - [#711](https://github.com/wishboards/wishboard/issues/711) — PosterPage: hardcoded Wi-Fi password and personal-domain fallback must fail closed.
  - [#712](https://github.com/wishboards/wishboard/issues/712) — Profile leakage: FetLife hardcoded in AccountPage, kink roles in generic constants.
  - [#714](https://github.com/wishboards/wishboard/issues/714) — Trust & clarity at the point of posting: public contacts, unanswerable Wishmail, passphrase loss, stale About.

#### Standalone

#### Website (wishboards.app repo)

- **[wishboards.app#45](https://github.com/wishboards/wishboards.app/issues/45)** — Claims accuracy: site says MIT and $0 — state the deliberate licensing split (core CC BY-NC 4.0; website content All Rights Reserved) and the real $0.52 cost.
- **[wishboards.app#46](https://github.com/wishboards/wishboards.app/issues/46)** — Epic: Website correctness & polish pass (header overlap, broken Storybook link, footer, duplication).
- **[wishboards.app#47](https://github.com/wishboards/wishboards.app/issues/47)** — Public lifestyle demo: content notice and a moderation/pruning policy for the live board.
