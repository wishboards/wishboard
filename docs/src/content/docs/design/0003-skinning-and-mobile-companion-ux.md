---
title: 'Design Document 0003: Skinning Architecture, Tactile Card Personalization, & Mobile Companion UX'
sidebar:
  label: 0003 Skinning & Mobile Companion UX
---

- **Status:** Implemented
- **Context Date:** October 2026
- **Companion ADR:** [ADR 0011](../../adr/0011-theming-skinning-and-mobile-companion-ux/)

## 1. Overview & Objectives

This design document establishes the concrete technical blueprints, component interfaces, mobile interaction models, and dual-target asset storage contracts required to implement **ADR 0011**.

It addresses three primary design goals:

1. **Aesthetic Parity with `wishboards.app`:** Establishing a semantic 3-tier CSS custom property token hierarchy (`--wb-*`) that replaces legacy hardcoded colors while implementing the modern dark glassmorphism ("Midnight Lounge") theme.
2. **Dual-Persona Skinning Contracts:**
   - **Persona A — Event Host Branding:** Runtime system branding (organization logos, brand colors, board background textures/graphics) configured live via `AdminPage` across both disconnected Raspberry Pi kiosks and AWS Serverless deployments.
   - **Persona B — Attendee Personalization:** Tactile per-wish 3×5 index card paper tints and pushpin styling, backed by database-persisted user preferences (`users.ui_preferences`).
3. **Mobile-First Companion Interface ("Controller vs. Canvas"):** Eliminating vertical scroll fatigue on mobile viewports (`375×667` to `390×844`) through progressive-disclosure bottom sheets, a focused 5-tab thumb-zone navigation bar, and a compact single-screen card composer.

---

## 2. Three-Tier Semantic CSS Token Hierarchy

All client stylesheets (`src/client/src/styles.css`), component CSS modules, and inline styles will consume tokens prefixed with `--wb-*`.

```mermaid
flowchart TD
    T1["Tier 1: Base Palette & Typography<br/>(Midnight Lounge, Daylight, High-Contrast)"] --> T2["Tier 2: Event Host / Organization Brand<br/>(Logo, Board Texture, Primary Accent, Surface Tint)"]
    T2 --> T3["Tier 3: Attendee & Card Personalization<br/>(Paper Tint, Pin Color, User High-Contrast Override)"]
```

### 2.1 Token Specification

| Token                      | Tier   | Default ("Midnight Lounge")  | Purpose                                                      |
| :------------------------- | :----- | :--------------------------- | :----------------------------------------------------------- |
| `--wb-bg-canvas`           | Tier 1 | `#080d1a`                    | Base viewport background color behind cards/kiosk            |
| `--wb-bg-surface`          | Tier 1 | `rgba(30, 41, 59, 0.78)`     | Glassmorphic container & card backdrop                       |
| `--wb-bg-surface-elevated` | Tier 1 | `rgba(51, 65, 85, 0.85)`     | Modal, bottom-sheet, and dropdown backdrop                   |
| `--wb-border-subtle`       | Tier 1 | `rgba(255, 255, 255, 0.12)`  | Glass card and container border highlight                    |
| `--wb-text-primary`        | Tier 1 | `#f8fafc`                    | Primary body and heading text                                |
| `--wb-text-secondary`      | Tier 1 | `#94a3b8`                    | Subtitles, labels, and timestamps                            |
| `--wb-accent-primary`      | Tier 2 | `#f59e0b`                    | Primary call-to-action button and active states (Warm Amber) |
| `--wb-accent-hover`        | Tier 2 | `#d97706`                    | Hover/focus state for primary buttons                        |
| `--wb-brand-logo-url`      | Tier 2 | `url('/logo.svg')`           | Host organization logo (header, kiosk, poster)               |
| `--wb-board-texture`       | Tier 2 | `url('/textures/cork.webp')` | Kiosk and display board surface texture                      |
| `--wb-card-paper-bg`       | Tier 3 | `#fef9c3` (Canary)           | 3×5 index card background color                              |
| `--wb-card-ink`            | Tier 3 | `#1e293b`                    | High-contrast dark ink on card paper                         |
| `--wb-pin-color`           | Tier 3 | `#ef4444` (Ruby)             | Rendered 3D pushpin head color                               |

---

## 3. Attendee Tactile Card & Account Personalization

### 3.1 Per-Wish 3×5 Card & Pushpin Colors (`wishes.card_style`)

To mirror the tactile experience of picking a colored index card and pushpin at an in-person convention booth:

```ts
export type CardPaperColor = 'ivory' | 'canary' | 'rose' | 'sky' | 'sage';
export type CardPinColor = 'ruby' | 'amber' | 'emerald' | 'sapphire' | 'violet';

export interface CardStyle {
  paperColor: CardPaperColor;
  pinColor: CardPinColor;
}
```

#### Curated Paper Color Specs (WCAG AA Dark Ink Contrast Guaranteed):

```css
[data-card-paper='ivory'] {
  --wb-card-paper-bg: #fdfbf7;
  --wb-card-ink: #1e293b;
}
[data-card-paper='canary'] {
  --wb-card-paper-bg: #fef9c3;
  --wb-card-ink: #1e293b;
}
[data-card-paper='rose'] {
  --wb-card-paper-bg: #ffe4e6;
  --wb-card-ink: #1e293b;
}
[data-card-paper='sky'] {
  --wb-card-paper-bg: #e0f2fe;
  --wb-card-ink: #1e293b;
}
[data-card-paper='sage'] {
  --wb-card-paper-bg: #dcfce7;
  --wb-card-ink: #1e293b;
}
```

### 3.2 User Account Appearance Preferences (`users.ui_preferences`)

- **Schema:**
  ```json
  {
    "themeMode": "host-default" | "midnight" | "daylight" | "corkhouse" | "high-contrast",
    "defaultCardColor": "ivory" | "canary" | "rose" | "sky" | "sage",
    "defaultPinColor": "ruby" | "amber" | "emerald" | "sapphire" | "violet"
  }
  ```
- **Lifecycle & Storage:**
  1. Unauthenticated attendees store selections in `globalThis.localStorage.getItem('wishboard_ui_preferences')`.
  2. Upon registration (`POST /api/users/register`) or login (`POST /api/users/login`), local preferences sync to `users.ui_preferences` in SQLite/libSQL.
  3. Updates from the **Account Page** dispatch `PUT /api/users/me` with `{ ui_preferences: ... }`.

---

## 4. Mobile Companion UX & Bottom-Sheet Interaction Models

On mobile viewports (`< 768px`), users interact with Wishboard as a **controller** rather than a passive viewing screen.

### 4.1 Mobile Viewport Layout Comparison

```
Current EnterWishPage (~2,200px scroll)        Proposed Companion EnterWishPage (~620px viewport)
┌─────────────────────────────────┐           ┌─────────────────────────────────┐
│ Live Wish Preview (card)        │           │ ┌─────────────────────────────┐ │
├─────────────────────────────────┤           │ │ [📌 Tap to cycle pin]       │ │
│ Wish Textarea (content)         │           │ │ 📝 Card Textarea...          │ │
├─────────────────────────────────┤           │ │         [⚪🟡🔴🔵🟢 Paper]   │ │
│ Contacts & Wishmail Form        │           │ └─────────────────────────────┘ │
├─────────────────────────────────┤           │ ┌─────────────────────────────┐ │
│ 30+ Inline Identity Pills       │           │ │ 👤 About Me      (2 active) │ │ -> Opens BottomSheet
├─────────────────────────────────┤           │ │ 🎯 Looking For    (1 active) │ │ -> Opens BottomSheet
│ Passphrase / Account Inputs     │           │ │ 📬 Contacts & Mail (Hidden) │ │ -> Opens BottomSheet
├─────────────────────────────────┤           │ └─────────────────────────────┘ │
│ Submit Button (far below fold)  │           │ [     Post Wish (1-Tap)       ] │
└─────────────────────────────────┘           └─────────────────────────────────┘
                                              [ Home | ✏️ Post | 🔍 Search | 💬 Mail | 👤 Me ]
```

### 4.2 Reusable `<BottomSheet>` Component Specification

Located at `src/client/src/components/common/BottomSheet.tsx`:

- **Accessibility:** Uses WAI-ARIA Dialog semantics (`role="dialog"`, `aria-modal="true"`, focus trapping).
- **Gestures:** Supports downward swipe-to-dismiss and tapping the backdrop scrim.
- **Keyboard Handling:** Sets `visualViewport` resize observers so opening on-screen mobile keyboards smoothly pans the drawer without breaking sticky `Done` buttons.

### 4.3 5-Tab Thumb-Zone Navigation Specification

To streamline navigation on handheld viewports (`< 768px`) and keep all primary interactions reachable within the natural thumb arc:

- **5 Dedicated Tabs (`MobileBottomBar`):**
  1. `Home` (`/`): Event overview, stats, and quick links.
  2. `Post` (`/wish/new`): High-contrast primary action pill for 1-tap card creation.
  3. `Search` (`/search`): Browse and filter active wishes with sticky category chips.
  4. `Inbox` (`/inbox`): `WishmailDashboard` with unread notification badge indicator.
  5. `Account` (`/account`): User profile, appearance preferences (`ui_preferences`), and saved wishes.
- **Redundant Tab Removal:** The ambient `Board` (`DisplayPage`) and `Admin` pages are removed from the mobile bottom bar to prevent clutter, remaining accessible via header/footer menus or account settings.

---

## 5. Event Host Branding Studio & Dual-Target Storage Contract

### 5.1 SQLite Schema Addition (`settings` Table)

```sql
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

Stored settings keys:

- `branding:preset` — Selected base preset (`midnight`, `corkhouse`, `daylight`, `custom`).
- `branding:colors` — JSON `{ "primary": "#f59e0b", "accent": "#fbbf24", "surface": "rgba(30,41,59,0.78)" }`.
- `branding:logo_id` — Image filename/key for the event logo.
- `branding:board_bg_id` — Image filename/key for the kiosk/display board background.
- `branding:board_texture` — Texture selection (`cork`, `slate`, `linen`, `custom`).

### 5.2 Dual-Target Asset Upload Pipeline

Event hosts can upload custom Logo and Board Background images directly from `AdminPage`:

```mermaid
sequenceDiagram
    participant Host as Admin UI (AdminPage)
    participant Server as Express API (/api/admin/branding/upload)
    participant Storage as Dual Storage (Pi FS or AWS S3)
    participant Kiosk as Kiosk Display & Phones

    Host->>Server: POST /api/admin/branding/upload (multipart/form-data)
    Note over Server: Validates MIME (PNG, JPG, WebP)<br/>Enforces raster-only policy (no SVG)
    alt Raspberry Pi / Kiosk Mode
        Server->>Storage: Writes to data/images/branding-{id}.webp
    else AWS Serverless Mode
        Server->>Storage: Streams to S3 (AWS_S3_BUCKET/images/branding-{id}.webp)
    end
    Server->>Server: Updates settings table in DB
    Server->>Kiosk: Broadcasts WebSocket sys:branding event
    Kiosk->>Kiosk: Updates :root CSS tokens and re-renders logo/canvas live
```

### 5.3 Raster-Only Upload Policy & SVG Trade-Off Evaluation

To ensure operational resilience and eliminate stored Cross-Site Scripting (XSS) risks without introducing heavy dependencies into serverless Lambdas and Raspberry Pi containers:

1. **Raster-Only Upload Policy**:
   - Logo and background file uploads are strictly limited to raster formats (`PNG`, `JPG`, `WebP`).
   - Rationale: Node.js does not provide a native `DOMParser` or SVG DOM sanitization runtime in standard production environments. Introducing server-side sanitization libraries (e.g., `isomorphic-dompurify`) increases package size and cold-start latency, while still exposing an XML parsing attack surface (SSRF, Billion Laughs entity expansion, polyglot payloads). Raster formats natively eliminate script execution vectors with zero extra dependencies.
2. **SVG Trade-Off Evaluation for Future Iterations**:
   - **Pros**: Lossless vector scaling across large 4K kiosk displays; small file size; dynamic CSS recoloring.
   - **Cons**: Substantial XSS surface area (embedded `<script>`, `<foreignObject>`, inline event handlers); complex sanitization required; potential CSS leakage into document scopes if inlined.
   - **Path Forward**: If vector logos are required in future phases, they should either be bundled as pre-sanitized assets in event profiles or served strictly via sandboxed `<img>` tags with strict CSP directives preventing script execution.

---

## 6. Implementation Phasing Matrix

| Phase       | Milestone Name                        | Scope & Deliverables                                                                                                                          | Verification Strategy                                                      |
| :---------- | :------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| **Phase 1** | **Visual Foundation & Account Prefs** | Token cascade (`--wb-*`), `wishboards.app` Midnight Lounge theme, `users.ui_preferences` column, `GET/PUT /api/users/me`, `npm run api:spec`. | Unit tests for `/api/users/me`, Prettier, ESLint, Visual regression check. |
| **Phase 2** | **Tactile Card Personalization**      | `wishes.card_style` column, zero-clutter swatches on `WishPreview`, `WishCard` rendering on Display and Search, `npm run api:spec`.           | Snapshot tests for `WishCard`, API schema contract tests.                  |
| **Phase 3** | **Mobile Companion UX**               | `<BottomSheet>` component, 5-tab `MobileBottomBar`, single-screen `HomePage` and `EnterWishPage`, sticky search chips.                        | Mobile viewport Playwright tests (`iPhone 14`, `Pixel 7`).                 |
| **Phase 4** | **Host Branding Studio**              | `settings` table, `PUT /api/admin/branding`, raster-only image upload (`PNG`, `JPG`, `WebP`), live WebSocket broadcast, `npm run api:spec`.   | Admin integration tests, S3 vs. Local FS upload tests.                     |

---

## 7. Theme-Token Audit Exemptions & CI Payload Budget (#750)

### 7.1 Intentional `--wb-*` Token Exemptions

All UI chrome in `src/client/src/components/` and `src/client/src/pages/` consumes `--wb-*` semantic tokens (with sensible fallbacks). The following five categories are intentionally exempt from `--wb-*` token migration:

| Category                                           | Location(s)                                                 | Rationale                                                                                                   |
| :------------------------------------------------- | :---------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| **Identity Sticker SVGs**                          | `src/client/src/components/AttributeInput.tsx`              | Fixed semantic icon strokes (`#d81b60`, `#1565c0`) for gender/identity sticker glyphs.                      |
| **QR Code High-Contrast Scanability**              | `src/client/src/pages/EnterWishPage.tsx`                    | Camera QR scanners require dark-on-white contrast (`bgColor="#ffffff"`, `fgColor="#0f172a"`) in all themes. |
| **Printable 8.5×11" Flyer**                        | `src/client/src/pages/PosterPage.tsx`                       | Fixed white-paper print palette (`#fff`, `#333`, `#1a73e8`, `#ff6b6b`, `#b91717`), independent of dark UI.  |
| **Canvas 2D & Camera Viewfinder**                  | `src/client/src/components/WishScanner.tsx`                 | `<canvas>` 2D stroke (`#1a73e8`) and camera viewfinder backdrop (`#000`) do not participate in CSS theming. |
| **Branding Studio Presets & Tactile Card Preview** | `src/client/src/components/admin/BrandingStudioSection.tsx` | Preset palette definitions, color-picker defaults, and live mock card/theme preview swatches.               |

### 7.2 Client Initial-Load Payload Budget

To protect captive-portal and kiosk first-load performance on local hardware (e.g., Raspberry Pi 4 Wi-Fi hotspots), CI enforces gzipped initial-load payload caps via `npm run build:budget` (`scripts/check-bundle-budget.js`):

| Asset Category  | Recorded Baseline (gzip) | CI Cap (+10% Headroom) | Scope                                                                                                               |
| :-------------- | :----------------------- | :--------------------- | :------------------------------------------------------------------------------------------------------------------ |
| **Initial JS**  | `276,009` B              | `303,610` B            | `<script type="module" src="/assets/...">` and `<link rel="modulepreload" href="/assets/...">` in `dist/index.html` |
| **Initial CSS** | `10,568` B               | `11,625` B             | `<link rel="stylesheet" href="/assets/...">` in `dist/index.html`                                                   |

- **Lazy-Loaded Chunks Excluded:** `scripts/check-bundle-budget.js` parses `dist/index.html` rather than scanning all of `dist/assets/`. Dynamically imported chunks (`WishScanner`, the ~15.5 MB `cardProcessor` OpenCV bundle, and `scanner.worker`) are excluded from the initial-load budget so scanner capabilities do not penalize first-paint metrics.
- **Updating Caps:** Any change that increases initial JS or CSS beyond +10% of the recorded baseline fails CI and requires either code-splitting/tree-shaking or an explicit architectural review updating `BASELINES` in `scripts/check-bundle-budget.js`.
