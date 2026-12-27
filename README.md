# Metal Seal Part Number Decoder

An open-source, zero-build engineering utility for decoding industrial metal seal part numbers across 6 major OEM catalogs—with dual Imperial/Metric conversions, 5-language i18n (`EN`, `中文`, `RU`, `FR`, `ES`), PDF datasheet export, and suggested [Sonkit Sealing](https://www.sonkitsealing.com/) cross-references.

**Live site:** https://www.metalseal-pn-decoder.com/

---

## Supported OEM Decoders

| Manufacturer | Page | Catalog Scope | Verified Example PN |
| :--- | :--- | :--- | :--- |
| **Parker Engineered Seals** | `parker.html` | C-Rings (`CI`/`CE`/`CA`), Spring C-Rings (`SI`/`SE`), E-Rings (`EI`/`EE`), O-Rings (`OI`/`ON`/`OP`/`OE`/`OM`/`OR`), U-Rings (`UI`/`UE`), Wire Rings (`WI`/`WE`) | `ECI-003160-12-14-6-CPC`, `EOI-002500-05-01-1-CPC` |
| **HTMS** | `htms.html` | Resilient metal seals (`CI`, `CE`, `OVI`, `OVE`, `JCE` dual-layer, etc.) | `CI-009931-3.96M-2/0-1-SN50`, `JCE-005000-4.00M-2/E-1-S50` |
| **Technetics Group** | `technetics.html` | Machined static metal seals (Series `1100`, `8100`, `9100`, `9200`, `9300`) | `9200-187-10250-12 08-(T)`, `8100-18-01-03 (T)` |
| **Garlock Helicoflex** | `garlock.html` | Commercial Metal O-Rings (Catalog Reference MOR 4) | `U2312-03625SEA`, `U6312-03625PFD` |
| **Trelleborg** | `trelleborg.html` | Wills Rings® O & C (`MOT`, `MOV`, `MOW`, `MCX`, `MCY`) — metric & inch | `MOTCG1000-1HS`, `MCXCG1500-1NU2` |
| **Eaton, JETSEAL Aerospace** | `eaton.html` | Resilient Metallic Seals (Form No. TF100-35D: C-Seals `61`–`63`, E-Seals `66`–`69`, Boss `80`) | `614A91-0036-C`, `664-90-0036-C` |

---

## Key Features

- **Zero-build static frontend:** Pure HTML5, Vanilla JS, and shared CSS tokens ([css/sonkit-common.css](css/sonkit-common.css), documented in [DESIGN.md](DESIGN.md)).
- **Dual-unit precision:** Simultaneous Imperial (`in`, `lbs/in`, `psi`) and Metric (`mm`, `µm`, `N/mm`, `MPa`) calculations verified against official OEM tables.
- **5-language i18n:** English, Chinese (`zh`), Russian (`ru`), French (`fr`), and Spanish (`es`) in `locales/` (technical alloy names and engineering units stay in English).
- **Direct URL deep-linking:** Append `?pn=<PART_NUMBER>` to any decoder page to auto-decode on load.
- **Cross-reference coverage dashboard:** 16-category metal ring seal matrix on the homepage (`js/coverage-matrix.js`, `js/coverage-dashboard.js`).
- **Live split-flap decode counters & optional inquiry API:** Vercel serverless functions in `api/` backed by Supabase (`supabase/migrations/`).

---

## Local Development & Testing

```bash
# Install dependencies (used by api/ serverless functions)
npm install

# Run all 9 automated test suites (decoders, Sonkit mappings, SEO/GEO, counters, coverage matrix)
npm test

# Static preview (frontend decoders only)
npm run dev

# Full local dev including /api/* serverless endpoints (requires Vercel CLI + .env.local)
npm run dev:vercel
```

### Environment Variables (Optional Backend Features)

Copy `.env.example` to `.env.local` (for local `vercel dev`) or configure in your Vercel project settings:

- `SUPABASE_URL`, `SUPABASE_ANON_KEY` — Enables decode counters, comments, and inquiry persistence. Apply migrations in `supabase/migrations/` (including `003_enable_rls_inquiries.sql` to enforce Row Level Security on customer inquiry tables).
- `RECAPTCHA_SECRET_KEY` — Google reCAPTCHA v2 server-side verification for comments and inquiries.
- `SENDGRID_API_KEY` (or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) — Inquiry email notifications.

---

## Project Structure

```text
├── index.html                  # Portal, multi-brand scoreboard & Sonkit coverage dashboard
├── parker.html / htms.html / technetics.html / garlock.html / trelleborg.html / eaton.html
├── css/sonkit-common.css       # Shared Precision Industrial Design System (see DESIGN.md)
├── js/                         # Decoder engines, coverage matrix & split-flap counter
├── locales/                    # 5-language translation files (en, zh, ru, fr, es)
├── api/                        # Vercel serverless endpoints (save-query, comments, inquiry)
├── supabase/migrations/        # SQL migrations & Row Level Security policies
├── decoder-specs/              # Engineering notes & catalog extraction specs (Markdown)
├── tests/                      # Automated Node.js test suites
├── DESIGN.md                   # Visual design tokens, typography, i18n & print rules
└── llms.txt / sitemap.xml      # SEO & GEO structured discovery files
```

---

## Disclaimer & License

This is an **independent engineering reference tool** powered by [Sonkit Sealing](https://www.sonkitsealing.com/). It is **not affiliated with, sponsored by, authorized by, or endorsed by** Parker Hannifin, HTMS, Technetics Group, Garlock, Trelleborg, or Eaton. All OEM trademarks belong to their respective owners, and third-party catalog PDFs are not redistributed in this repository. Always verify critical sealing dimensions and operating limits against official manufacturer documentation.

Released under the [MIT License](LICENSE).
