---
name: "Metal Seal PN Decoder — Precision Industrial Design System"
version: "2.0.0"
scope: "index.html + 6 OEM decoders (parker, htms, technetics, garlock, trelleborg, eaton) via css/sonkit-common.css"
stack: "Zero-build Vanilla HTML5 + Shared CSS Custom Properties (css/sonkit-common.css) + Vanilla JS"
locales: ["en", "zh", "ru", "fr", "es"]
references:
  - "Anthropic frontend-design (subject-grounded identity, intentional typography, compact palette, a11y floor)"
  - "OpenAI frontend-skill (visual/content/interaction thesis, max 2 typefaces, operational vs. editorial restraint)"
  - "Google Stitch / Impeccable DESIGN.md spec (machine-readable tokens + 9 canonical sections)"
tokens:
  colors:
    canvas: "#F6F7F9"
    surface: "#FFFFFF"
    surfaceSubtle: "#EEF1F5"
    inkPrimary: "#0F172A"
    inkSecondary: "#475569"
    inkMuted: "#64748B"
    borderDefault: "#D8DEE6"
    borderStrong: "#94A3B8"
    headerDark: "#0F172A"
    sonkitPrimary: "#0D7A6F"
    sonkitHover: "#0A645B"
    sonkitSurface: "#EAF6F4"
    sonkitBorder: "#99D6CE"
    danger: "#C62828"
    success: "#15803D"
    brands:
      parker:
        accent: "#FDB913"
        accentHover: "#E5A300"
        accentText: "#8A5D00"
        accentSurface: "#FFFBEB"
        accentOnFill: "#0F172A"
      htms:
        accent: "#005CA9"
        accentHover: "#004785"
        accentText: "#004785"
        accentSurface: "#EFF6FF"
        accentOnFill: "#FFFFFF"
      technetics:
        accent: "#D91E2A"
        accentHover: "#B51620"
        accentText: "#B51620"
        accentSurface: "#FEF2F2"
        accentOnFill: "#FFFFFF"
      garlock:
        accent: "#059669"
        accentHover: "#047857"
        accentText: "#047857"
        accentSurface: "#ECFDF5"
        accentOnFill: "#FFFFFF"
      trelleborg:
        accent: "#1D4ED8"
        accentHover: "#1E40AF"
        accentText: "#1E40AF"
        accentSurface: "#EFF6FF"
        accentOnFill: "#FFFFFF"
      eaton:
        accent: "#0066B3"
        accentHover: "#004E8A"
        accentText: "#004E8A"
        accentSurface: "#F0F7FF"
        accentOnFill: "#FFFFFF"
  typography:
    sans: "'IBM Plex Sans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', system-ui, -apple-system, sans-serif"
    mono: "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace"
  radii:
    xs: "4px"
    sm: "6px"
    md: "8px"
    lg: "12px"
  spacing:
    base: "4px"
    containerPortal: "1160px"
    containerDecoder: "960px"
---

# DESIGN.md — Metal Seal Part Number Decoder

Single source of truth for visual design, semantic tokens, typography, layout, interaction, i18n resilience, and print/PDF styling across the **Portal** (`index.html`) and all **6 OEM Decoders** (`parker.html`, `htms.html`, `technetics.html`, `garlock.html`, `trelleborg.html`, `eaton.html`), implemented centrally via [css/sonkit-common.css](css/sonkit-common.css).

---

## 1. Visual Theme, Atmosphere & Design Thesis

### Visual Thesis (OpenAI `frontend-skill` + Anthropic `frontend-design`)
**"Swiss Industrial Metrology meets Modern OEM Datasheet."**
This platform serves mechanical engineers, sealing specialists, and B2B procurement teams working with extreme-environment metal seals (aerospace, semiconductor, nuclear, energy). Every surface should feel like a precision metrology instrument and an authoritative factory catalog—never a generic SaaS template.

- **Materiality & Energy:** Matte architectural paper (`#F6F7F9`), crisp white technical sheets (`#FFFFFF`), machined dark-steel navigation & hero (`#0F172A` with a subtle `28px` hairline blueprint grid), brushed-metallic split-flap live decode scoreboards (`js/decode-counter.js`), and sharp `1px` borders (`#D8DEE6`) instead of heavy shadows or muddy gradients.
- **Surface Split (Portal vs. Operational Workbench):**
  - **Portal (`index.html`):** Restrained technical showcase—multi-brand live split-flap scoreboard, 6-OEM decoder selector grid, 16-product **Sonkit Metal Ring Seal Coverage Dashboard**, concise capabilities, 6 framed video previews, specialist credibility, comments, and independent legal footer.
  - **Decoders (`parker.html` … `eaton.html`):** High-density utilitarian engineering workbench—compact header, segmented 5-language bar, catalog citation banner, monospace PN input + sample chips, live per-brand split-flap counter, numbered specification ledger with side-by-side Imperial/Metric units, Sonkit cross-reference & RFQ footer, GEO engineering reference tables, and independent legal footer.
- **Interaction Thesis (3 Restrained Mechanical Micro-Interactions):**
  1. **Decode Settle:** Decoded specification sheets appear with a crisp `180ms cubic-bezier(0.2, 0.8, 0.2, 1)` `4px` settle.
  2. **Tactile Split-Flap & Copy Feedback:** Solari-style brushed-metallic flaps flip on verified new decodes (`js/decode-counter.js`); example chips and Sonkit cross-reference buttons give immediate crisp border/state feedback.
  3. **Accessible Inquiry Sheet:** `#inquiryModal` uses sticky header + footer with internal scrolling body, full-width bottom sheet on mobile (`< 640px`), and full `prefers-reduced-motion` support.

---

## 2. Color Palette & Semantic Roles

### Base Palette (Shared Across All 7 Pages)

| Token | Hex | Role | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F7F9` | Page backdrop (cool architectural off-white) | Reduces glare vs. pure white |
| `--bg-surface` | `#FFFFFF` | Spec sheets, brand cards, coverage table, modals | Primary data surface |
| `--bg-subtle` | `#EEF1F5` | Unit boxes, section header strips, pills | Hairline contrast against white |
| `--nav-bg` | `#0F172A` | Sticky top header & blueprint-grid hero | Unified machined-steel frame |
| `--ink-primary` | `#0F172A` | Headings, decoded values, primary numbers | `16.8:1` on white (AAA) |
| `--ink-secondary` | `#475569` | Row labels, prose, table text | `7.5:1` on white (AAA) |
| `--ink-muted` | `#64748B` | Footnotes, unit sub-labels, disclaimers | `4.7:1` on white (AA) |
| `--border-default` | `#D8DEE6` | Primary `1px` hairline rules | Crisp engineering grid feel |
| `--border-strong` | `#94A3B8` | Input borders, secondary button frames | Clear interactive affordance |

### Manufacturer Brand Accent Swap (`body[data-translation-file="<brand>"]`)
All 6 decoder pages already declare `data-translation-file="<brand>"` on `<body>`, allowing `css/sonkit-common.css` to enforce **1 dominant brand accent per decoder** without duplicating stylesheets:

| Brand | `--brand-accent` | `--brand-hover` | `--brand-text` (Text on Light) | `--brand-surface` | `--brand-on-fill` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Parker** | `#FDB913` | `#E5A300` | `#8A5D00` *(AA compliant)* | `#FFFBEB` | `#0F172A` *(Dark ink on gold)* |
| **HTMS** | `#005CA9` | `#004785` | `#004785` | `#EFF6FF` | `#FFFFFF` |
| **Technetics** | `#D91E2A` | `#B51620` | `#B51620` | `#FEF2F2` | `#FFFFFF` |
| **Garlock** | `#059669` | `#047857` | `#047857` | `#ECFDF5` | `#FFFFFF` |
| **Trelleborg** | `#1D4ED8` | `#1E40AF` | `#1E40AF` | `#EFF6FF` | `#FFFFFF` |
| **Eaton** | `#0066B3` | `#004E8A` | `#004E8A` | `#F0F7FF` | `#FFFFFF` |

> **Accessibility Rule (Parker Gold):** Never place white text on `#FDB913` or `#FDB913` text on white. Always use `#0F172A` on gold fills (`10.5:1`) and `#8A5D00` (`5.4:1`) for gold-themed labels/codes on light surfaces.

### Sonkit Factory & Conversion Tokens (Fixed Across All 7 Pages)

| Role | Token | Value | Usage |
| :--- | :--- | :--- | :--- |
| **Sonkit Primary / Quote CTA** | `--sonkit-primary` / `--sonkit-hover` | `#0D7A6F` / `#0A645B` | `.btn-sonkit-quote`, Sonkit coverage column header, "Why Sonkit" accent |
| **Sonkit Cross-Reference** | `--sonkit-bg` / `--sonkit-border` | `#EAF6F4` / `#99D6CE` | `#btnConvertSonkit` / `.btn-sonkit-xref` |
| **Validation Error** | `--status-danger` / `--status-danger-bg` | `#C62828` / `#FEF2F2` | `.error-msg`, required fields |
| **Success State** | `--status-success` / `--status-success-bg` | `#15803D` / `#F0FDF4` | Confirmation banners, active indicators |

---

## 3. Typography Rules

**Strict Limit:** Maximum **2 web typefaces** (`IBM Plex Sans` + `IBM Plex Mono`, loaded via Google Fonts with Cyrillic + Latin-Extended coverage for EN/RU/FR/ES), backed by system CJK (`PingFang SC`, `Noto Sans SC`, `Microsoft YaHei`) for Chinese.

| Role | Font Family | Size | Weight | Features |
| :--- | :--- | :--- | :--- | :--- |
| **Portal H1** | `--font-sans` | `clamp(1.75rem, 3.2vw, 2.4rem)` | `700` | `-0.025em` tracking, `1.15` line-height |
| **Decoder H1** | `--font-sans` | `clamp(1.35rem, 2.4vw, 1.8rem)` | `700` | `-0.02em` tracking |
| **Section / Ledger Header** | `--font-sans` | `0.8rem` (`12.8px`) | `600` | `0.06em` tracking, `uppercase` |
| **Body / Spec Text** | `--font-sans` | `0.9375rem` (`15px`) | `400` | `1.55` line-height |
| **PN Input & Decoded Codes** | `--font-mono` | `1.0625rem` (`17px`) | `600` | `0.04em` tracking, `uppercase` |
| **Dimensions, Loads, Pressures, Matrix Tags** | `--font-mono` | `0.9rem–0.9375rem` | `600` | `font-variant-numeric: tabular-nums;` |

- Keep technical alloy names (`Alloy 718`, `Inconel X-750`, `Waspaloy`) and units (`mm`, `µm`, `psi`, `MPa`, `lbs/in`, `N/mm`) in English across all 5 locales.

---

## 4. Component Stylings

- **Sticky Header (`header`):** Machined-steel `#0F172A`, `min-height: 60px`, `2px solid var(--brand-accent)` bottom border on decoders, compact nav pills that wrap cleanly on smaller viewports.
- **Blueprint-Grid Hero (`.hero`):** `#0F172A` with subtle `28px` hairline grid, crisp white title, muted `#CBD5E1` subtitle, and translucent `.sonkit-independent-badge` linking to Sonkit Sealing.
- **Segmented Language Switcher (`#language-switcher`):** Clean horizontal pill bar on `--bg-surface`, hiding informal flag emojis (`.lang-flag { display: none; }`) so buttons stay crisp and compact across Windows/macOS and 5 locales, with solid `#0F172A` active state.
- **Split-Flap Scoreboards (`#brandScoreboard`, `#decodeCounter`):** Preserves the brushed metallic silver panel + gunmetal Solari split-flap aesthetics injected by `js/decode-counter.js`, framed harmoniously against `#F6F7F9` canvas.
- **6-OEM Brand Cards (`.brand-grid`):** `repeat(3, minmax(0, 1fr))` on desktop, `1px solid var(--border-default)` + `3px` brand top rule, crisp typography, brand-colored `Launch Decoder` action pills, subtle `2px` hover lift.
- **Sonkit Coverage Dashboard (`#coverage-dashboard`):** Hairline bordered white container, `#0F172A` table header with `#0D7A6F` Sonkit column (no redundant 100% pill), tabular monospace OEM series tags, 2-column chart panels, and structured "Why Cross-Reference with Sonkit?" factory strip.
- **Decoder Workbench (`.decoder-wrapper > .container`):** `max-width: 960px`, hairline sheet with `3px` top `--brand-accent` bar, monospace `#partNumberInput` / `#htmsInput` / etc., structured `.example-link` chips, 2-column `.grid-row` ledger with equal-width `.unit-box` cells, and `.geo-reference` catalog tables.
- **Inquiry Modal (`#inquiryModal`):** Flex column (`max-height: 90dvh`) with sticky `.modal-header` and `.modal-footer` so `.modal-body` scrolls independently on mobile keyboards.
- **Legal Footer (`footer.site-legal-footer`):** Subtle `#EEF1F5` band with crisp white `.legal-disclaimer` card and `3px` left steel rule.

---

## 5. Layout Principles & Breakpoints

- **Portal Container:** `1160px` max-width; **Decoder Container:** `960px` max-width; `4px` base spacing grid.
- **Desktop (`>= 960px`):** 3-column brand grid, 2-column preview video grid, 2-column spec ledger (`minmax(180px, 240px) 1fr`).
- **Tablet (`641px–959px`):** 2-column brand grid, 2-column KPI bar, 1-column preview grid.
- **Mobile (`<= 640px`):** Single-column stacked inputs & spec rows, preserved 2-column Imperial/Metric unit boxes, full-width bottom-sheet inquiry modal, `>= 42px` tap targets.

---

## 6. Depth & Elevation

Border-first, shadow-minimal hierarchy:
- **Level 0 (Canvas):** `#F6F7F9`
- **Level 1 (Sheet):** `#FFFFFF` + `1px solid #D8DEE6` + `0 1px 2px rgba(15, 23, 42, 0.04)`
- **Level 2 (Interactive Hover):** Brand accent border + `0 6px 16px rgba(15, 23, 42, 0.08)`
- **Level 3 (Modal Overlay):** `rgba(15, 23, 42, 0.56)` backdrop + `0 20px 40px -12px rgba(15, 23, 42, 0.28)`

---

## 7. Do's & Don'ts

- **Do** author shared visual updates in [css/sonkit-common.css](css/sonkit-common.css) so all 7 pages stay visually synchronized.
- **Do** keep `npm test` (all 8 suites covering decoders, Parker-Sonkit Wire Ring mapping, SEO/GEO, decode counter, coverage matrix, and save-query API) 100% green after any UI change.
- **Do** preserve all `.sonkit-independent-badge`, `footer.site-legal-footer`, `Launch Decoder` pill hooks, `#brandScoreboard`, `#decodeCounter`, and `?pn=` auto-decode hooks checked by tests.
- **Don't** use generic AI SaaS tropes (purple gradients, glassmorphism over busy imagery, oversized `rounded-2xl` nested card soup).
- **Don't** use fixed widths on translated labels—Russian (`ru`), French (`fr`), and Spanish (`es`) strings expand `1.5×–2.5×` over Chinese/English.
- **Don't** alter any verified OEM lookup tables or performance numbers during styling work.

---

## 8. Print / PDF & Reduced Motion

- `@media print` hides navigation, hero chrome, language bar, input controls, scoreboards, action buttons, and modals; renders clean high-contrast `#FFFFFF` / `#000000` engineering specification rows with `break-inside: avoid`.
- `@media (prefers-reduced-motion: reduce)` collapses decorative transitions and animations to `0.01ms`.

---

## 9. Agent Prompt Guide

> *"Follow `DESIGN.md` and keep shared theme rules in `css/sonkit-common.css`. Preserve all 6 OEM decoder tables, `data-translation-file` brand hooks, `data-i18n` keys, Sonkit independent badge, legal disclaimer footer, split-flap scoreboard, and coverage matrix invariants. Run `npm test` after every edit and visually verify desktop and mobile in EN, RU, and ZH."*
