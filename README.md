# Metal Seal Part Number Decoder

An open-source, zero-build engineering utility for decoding industrial metal seal part numbers across **7 major OEM catalogs**—featuring a universal homepage part-number router, dual Imperial/Metric conversions, 5-language i18n (`EN`, `中文`, `RU`, `FR`, `ES`), PDF export, 25 catalog-verified reference guides, and suggested [Sonkit Sealing](https://www.sonkitsealing.com/) cross-references.

**Live site:** https://www.metalseal-pn-decoder.com/

---

## Supported OEM Decoders

All routes use Vercel `cleanUrls` (extensionless URLs) and support `?pn=<PART_NUMBER>` deep-linking for instant auto-decode on load.

| Manufacturer | Route | Catalog Scope | Verified Example PN |
| :--- | :--- | :--- | :--- |
| **Parker Engineered Seals** | `/parker` | C-Rings (`CI`/`CE`/`CA`), Spring C-Rings (`SI`/`SE`), E-Rings (`EI`/`EE`), O-Rings (`OI`/`ON`/`OP`/`OE`/`OM`/`OR`), U-Rings (`UI`/`UE`), Wire Rings (`WI`/`WE`) — English & Metric | `ECI-003160-12-14-6-CPC`, `EOI-002500-05-01-1-CPC` |
| **HTMS** | `/htms` | Resilient metal seals (`CI`, `CE`, `OVI`, `OVE`, `OGI`, `OGE`, `CSI`, `CSE`, `JCE` dual-layer, etc.) | `CI-009931-3.96M-2/0-1-SN50`, `JCE-005000-4.00M-2/E-1-S50` |
| **Technetics Group** | `/technetics` | Machined static metal seals (Series `1100`, `8100`, `9100`, `9200`, `9300`) | `9200-187-10250-12 08-(T)`, `8100-18-01-03 (T)` |
| **Garlock Helicoflex** | `/garlock` | Commercial Metal O-Rings (Catalog Reference MOR 4) | `U2312-03625SEA`, `U6312-03625PFD` |
| **Trelleborg** | `/trelleborg` | Wills Rings® O & C (`MOT`, `MOV`, `MOW`, `MCX`, `MCY`) — metric & inch (April 2025 catalog) | `MOTCG1000-1HS`, `MCXCG1500-1NU2` |
| **Eaton** | `/eaton` | Resilient Metallic Seals (Form No. TF100-35D: C-Seals `61`–`63`, E-Seals `66`–`69`, Boss `80`) | `614A91-0036-C`, `664-90-0036-C` |
| **JETSEAL** | `/jetseal` | Metallic Seals (JETCAT No. 02–05: C-Seals `CI`/`CE`/`CA`, E-Seals `EI`/`EE`/`HI`/`HE`/`WI`/`WE`, V-Seals `VI`/`VE`, Omega Seals `MI`/`ME`) | `JCI 02707-030101-SSA`, `JEI 04249-010101-SSA` |

---

## Key Features

- **Universal Part-Number Lookup:** Paste any supported OEM part number on the homepage (`js/studio.js`) to detect the manufacturer format and jump straight to the matching decoder with `?pn=` prefilled.
- **Searchable Local Decode History:** Browser-local, searchable history of decoded part numbers shared across all 7 OEM decoders (`js/decoder-history.js`) with one-click reopen.
- **Interactive Cross-Reference Walkthrough & 7-OEM Video Previews:** Inspect part-number fields segment-by-segment on the homepage, compare suggested Sonkit equivalents, and browse tabbed walkthrough demos for all 7 catalogs.
- **Zero-Build Static Frontend:** Pure HTML5, Vanilla JS, and shared CSS (`css/sonkit-common.css` + `css/studio.css`, documented in [DESIGN.md](DESIGN.md)).
- **Dual-Unit Engineering Precision:** Simultaneous Imperial (`in`, `lbs/in`, `psi`) and Metric (`mm`, `µm`, `N/mm`, `MPa`) outputs verified against published OEM catalog tables.
- **5-Language i18n:** English, Chinese (`zh`), Russian (`ru`), French (`fr`), and Spanish (`es`) in `locales/` (technical alloy designations and engineering units remain in English).
- **25 Catalog-Verified Engineering Guides (`/guides/`):** Generated directly from the verified decoder tables via `scripts/generate-guides.mjs` with JSON-LD (`BreadcrumbList`, `TechArticle`, `FAQPage`), worked examples, and `sitemap.xml` / `llms.txt` discovery.
- **Coverage Dashboard & Live Split-Flap Scoreboard:** 16-category metal ring seal product matrix (`js/coverage-matrix.js`, `js/coverage-dashboard.js`) and real-time per-brand decode counters (`js/decode-counter.js`) backed by Vercel serverless functions + Supabase.

---

## Local Development & Testing

```bash
# Install dependencies (used by api/ serverless functions)
npm install

# Run all 13 automated test suites
npm test

# Local clean-URL static preview (supports /parker, /jetseal, /guides/, etc.)
npm run preview:local

# Alternative simple static server
npm run dev

# Full local dev including /api/* serverless endpoints (requires Vercel CLI + .env.local)
npm run dev:vercel
```

### Useful Scripts

- `npm run generate:guides` — Regenerates all 25 static pages under `guides/` directly from the verified decoder code tables.
- `npm run record:oem-previews` — Re-records the `.webm`/`.mp4` walkthrough demos and `.webp` posters for all 7 OEM decoders (`scripts/record-oem-previews.mjs`).
- `npm run ping:indexnow` — Submits canonical URLs from `sitemap.xml` to IndexNow after publishing new guides or routes.
- `npm test` — Runs all 13 suites: Technetics, Garlock, Trelleborg, Eaton, JETSEAL, Parker→Sonkit mapping, SEO/GEO, SEO guides, decode counter, `save-query` API, coverage matrix, universal homepage router (`studio.test.js`), and local decode history (`decoder-history.test.js`).

### Environment Variables (Optional Backend Features)

Copy `.env.example` to `.env.local` (for local `vercel dev`) or configure in your Vercel project settings:

- `SUPABASE_URL`, `SUPABASE_ANON_KEY` — Enables `/api/save-query` decode counters, comments, and inquiry persistence. Apply SQL migrations in `supabase/migrations/` (including `003_enable_rls_inquiries.sql` to enforce Row Level Security on customer inquiry tables).
- `RECAPTCHA_SECRET_KEY` — Google reCAPTCHA v2 server-side verification for `/api/submit-comment` and `/api/submit-inquiry`.
- `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` (or optional SMTP fallback `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) — Inquiry email notifications.

---

## Project Structure

```text
├── index.html                  # Portal, universal PN router, cross-reference walkthrough & dashboard
├── parker.html / htms.html / technetics.html / garlock.html / trelleborg.html / eaton.html / jetseal.html
├── guides/                     # Generated guides hub + 24 catalog-verified engineering guides
├── css/                        # Shared design system (sonkit-common.css) & portal/decoder theme (studio.css)
├── js/                         # OEM decoders, universal router, decode history, coverage matrix & counter
├── locales/                    # 5-language translation files (en, zh, ru, fr, es) for all 7 OEMs
├── api/                        # Vercel serverless endpoints (save-query, comments, inquiry)
├── supabase/migrations/        # SQL migrations & Row Level Security policies
├── scripts/                    # Guide generator, local preview server, IndexNow & demo recorder
├── decoder-specs/              # Engineering notes & catalog extraction specs (Markdown)
├── tests/                      # 13 automated Node.js test suites
├── DESIGN.md                   # Visual design tokens, typography, i18n & print rules
├── vercel.json                 # Vercel config (cleanUrls: true)
└── llms.txt / sitemap.xml      # SEO & GEO structured discovery files
```

---

## Contributing & Data Integrity

Pull requests for bug fixes, translations, accessibility improvements, and additional verified catalog coverage are welcome. Please follow these rules:

1. **Strict catalog accuracy:** Never invent, extrapolate, or guess OEM part-number codes, dimensions, material limits, or cross-reference mappings. Cite the exact published catalog/table for any engineering change.
2. **Keep generated guides in sync:** If you update decoder lookup tables or guide templates, run `npm run generate:guides` and commit the regenerated files under `guides/`.
3. **Verify before opening a PR:** Run `npm test` and confirm all 13 test suites pass with zero failures.
4. **No copyrighted PDFs or secrets:** Do not commit manufacturer catalog PDFs, `.env` files, or API keys.

---

## Disclaimer & License

This is an **independent engineering reference tool** powered by [Sonkit Sealing](https://www.sonkitsealing.com/). It is **not affiliated with, sponsored by, authorized by, or endorsed by** Parker Hannifin, HTMS (High Tech Metal Seals), Technetics Group, Garlock, Trelleborg Sealing Solutions, Eaton, or JETSEAL. All OEM trademarks belong to their respective owners, and third-party catalog PDFs are not redistributed in this repository. Decoded outputs and Sonkit cross-reference part numbers are **Suggested Equivalents** for engineering reference only—always verify final seal selection, groove dimensions, materials, and certifications against engineering drawings and actual operating conditions.

Released under the [MIT License](LICENSE).
