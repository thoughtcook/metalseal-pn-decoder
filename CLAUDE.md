# CLAUDE.md

Web-based Metal Seal Part Number Decoder (Parker, HTMS, Technetics, Garlock, Trelleborg, Eaton & JETSEAL) with 5-language i18n, Sonkit PN cross-reference, coverage dashboard, live split-flap decode scoreboards, PDF export, and Vercel serverless endpoints (`api/`).

## Architecture (Source of Truth)

- `index.html` — Manufacturer portal, multi-brand live scoreboard, 7-OEM selector, and Sonkit coverage dashboard
- `parker.html`, `htms.html`, `technetics.html`, `garlock.html`, `trelleborg.html`, `eaton.html`, `jetseal.html` — OEM decoders (with shared modules in `js/`)
- `css/sonkit-common.css` & `DESIGN.md` — Shared precision-industrial design system, CSS tokens (`:root` + `body[data-translation-file="<brand>"]`), typography, i18n layout, and print/PDF rules
- `i18n.js` & `locales/{parker,htms,technetics,garlock,trelleborg,eaton}-{en,zh,ru,fr,es}.json` — Translation loader and locale files
- `api/` — Vercel serverless functions (`submit-inquiry.js`, `save-query.js`, `submit-comment.js`, `get-comments.js`) using `@supabase/supabase-js` and `nodemailer`
- `scripts/` — Vercel CLI helper scripts

## Commands & Verification

```bash
npm run dev       # Local static server on :8000
npm run dev:vercel
npm test          # Runs node --test tests/*.test.mjs (Parker, HTMS, unit conversions, locale key parity)
```

Run `npm test` after any edit to `parker.html`, `htms.html`, or `locales/*.json`.

## Domain & Engineering Judgment Calls

- **Keep technical terms in English** across all `locales/*.json` files (alloy names like `Alloy 718`, units like `mm`, `psi`, `MPa`).
- **Engineering data authority**: Never invent dimensions or load/pressure specs; verify against official catalogs (Parker Design Guide E-71–E-77, HTMS catalog).
- **Vented vs. Non-Vented O-Rings (Parker)**: `OI` (vented) uses `pV`; `ON` (non-vented) uses `pNV`.
- **Adding a locale**: Create both `locales/parker-<lang>.json` and `locales/htms-<lang>.json` matching all keys in `*-en.json` (enforced by `npm test`), then add the switcher button in both HTML files.
