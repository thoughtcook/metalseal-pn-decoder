# Garlock Helicoflex decoder specification

Status: VERIFIED for Garlock Helicoflex Metal O-Rings (commercial O-ring specification).
Metal C-Rings: no positional part-number code table in the supplied catalog. Do not decode C-Rings from the O-Ring tables.

Source files are Johnny's PDFs from `11 Competitor Research/Garlock`. No publication year is printed. PDF creation dates below are file metadata only.

## 1. Documents

### Garlock Helicoflex Metal O-Rings — Catalog Reference MOR 4

- Reference edition: Garlock Helicoflex Metal O-Rings Catalog MOR 4 (8 PDF pages, created 2002-08-21; copyrighted OEM manual not redistributed in this repository)
- Watermarked copy: `/workspace/decoder-specs/garlock-metal-o-ring.pdf` (392,714 bytes, 8 PDF pages, same creation date 2002-08-21, modified 2025-01-21)
- Cover title: METAL O-RINGS / Garlock Helicoflex / High Performance Seals and Sealing Systems
- Back page: Garlock Sealing Technologies, Garlock Helicoflex, Columbia, SC; Cefilac, S.A.; Catalog Reference: MOR 4
- These two files are the same MOR 4 catalog, not different series. The larger file is stamped `КОПИЯ` (Russian for "copy") on the pages. After ignoring that stamp and blank lines, the extracted text matches, including the product-number page. Prefer the clean copy for CloudAgent.
- Brand: Garlock Helicoflex, under Garlock Sealing Technologies. Not a Technetics-branded brochure.

PDF page order is not the printed page order:

| PDF page | Printed page | Content |
|---|---|---|
| 1 | cover | METAL O-RINGS |
| 2 | 2 | General information |
| 3 | 7 | Groove assembly; cites `U2312-03625 SEA` |
| 4 | 6 | Load characteristics; standard tubing wall thickness |
| 5 | 3 | Materials, plating, seal types NP / SE / PF |
| 6 | 4 | Type, material, size, plating selection |
| 7 | 5 | Sealing-level charts |
| 8 | unnumbered back | COMMERCIAL O-RING SPECIFICATION and Catalog Reference MOR 4 |

### Garlock Helicoflex Metal C-Rings — Catalog Reference MCR 2A

- `/workspace/decoder-specs/garlock-c-ring.pdf` (100,352 bytes, 6 PDF pages, created 2001-01-18)
- Cover: METAL C-RINGS / Garlock Helicoflex
- Back page lists Garlock Helicoflex and Garlock Sealing Technologies, BFGoodrich logo, Catalog Reference: MCR 2A
- Inspected with pdftotext and page renders. Materials, plating/coating names, wall thickness (Thin/Heavy), and groove dimensions are described in words. No positional part-number diagram, no material codes, no coating codes, and no sample part number.

## 2. Metal O-Ring part-number syntax

Source: PDF page 8, "COMMERCIAL O-RING SPECIFICATION", both MOR 4 files. Diagram boxes, left to right:

`U` | material | tubing OD | wall thickness | OD inches | OD thousandths | type | coating

Written catalog example (PDF page 8):

`U2312-03625SEA`

Same example on PDF page 3 (printed page 7), with a space before the type:

`U2312-03625 SEA`

Segment rules, from the diagram labels and the worked example:

| Position | Diagram label | Width in the example | Rule |
|---|---|---|---|
| 1 | Denotes Metal O-Ring | 1 letter | `U` |
| 2 | MATERIALS | 1 character | See material table |
| 3 | Tubing OD (Thirty Seconds) | 1 digit | Example: `3` = 3/32" (2.38mm) tube size |
| 4 | Wall Thickness (Thousandths) | 2 digits | Example: `12` = .012" (0.30mm) wall thickness |
| separator | not drawn in the diagram boxes | hyphen | Both written examples place a hyphen here |
| 5 | METAL O-RING OD (Inches) (Thousandths) | 5 digits, shown as boxes `03` and `625*` | Example: `03625` = 3.625" (92.08mm) OD |
| 6 | TYPE | 2 letters | See type table |
| 7 | COATINGS | 1 letter | See coating table |

Pattern of the written example: `U` + 1 material + 1 tubing-OD digit + 2 wall digits + `-` + 5 OD digits + 2 type letters + 1 coating letter.

The asterisk printed on diagram box `625*` is not part of the written part number, and no footnote text is attached to that asterisk. Do not treat `*` as a code.

The diagram does not draw the hyphen. The written examples do. Canonical display form: `U2312-03625SEA`. Also accept the printed spaced form `U2312-03625 SEA` as the same part number.

## 3. Code tables (verbatim)

All tables in this section are on PDF page 8 unless noted.

### Materials

- `2` Stainless Steel 321
- `5` Alloy 600
- `6` Alloy X-750
- `7` Stainless Steel 304
- `8` Stainless Steel 316
- `9` Stainless Steel 347
- `X` As Specified

Note: Contact our engineering staff for other available materials.

### Metal O-Ring OD

Label: METAL O-RING OD (Inches) (Thousandths)

Note: for I.D. Controlled O-Ring please contact our engineering staff for a part number.

No I.D.-controlled part-number format is printed.

### Type

- `SE` Self-energized on ID
- `PF` Pressure Filled
- `NP` Not self-energized, not pressure filled
- `SO` Self-energized on OD
- `SX` Self-energized as specified

### Coatings

- `A` Silver .001/.002 (0.03/0.05)
- `B` Silver .002/.003 (0.05/0.08)
- `D` Teflon .001/.003 (0.03/0.08)
- `E` Teflon .003/.004 (0.08/0.10)
- `N` None
- `T` Nickel .001/.002 (0.03/0.05)

No coating code `C` is printed.

### Worked example text (PDF page 8)

"The above example, U2312-03625SEA, indicates a type 321 stainless steel O-Ring, 3/32" (2.38mm) tube size, .012" (0.30mm) wall thickness, 3.625" (92.08mm) OD, self energized (ID) and .001-.002" (0.03/0.05mm) silver plating."

### Related descriptive tables (not part-number codes)

These do not add characters to the commercial part number. Wall thickness in the part number is in thousandths, not the letters T/M/H.

PDF page 5 (printed page 3), DIFFERENT TYPES OF SEALS:

- PLAIN Type: NP — "NP (Not self energized or Pressure filled)"
- SELF-ENERGIZING Type: SE — vented, usually on the inner periphery
- PRESSURE FILLED Type: PF — filled with inert gas at 600 PSI (41 bar); designed for 800 to 2000°F (425-1093°C)

PDF page 6 (printed page 4):

- TYPE NP: vacuum to 100 PSI (7 bar)
- TYPE SE: pressure above 100 PSI (7 bar) and temperature up to 1800°F (982°C)
- TYPE PF: high pressure and high temperature from 800°F (426°C) to 2000°F (1093°C)

Material selection on that page lists Stainless Steel 321, Alloy 600, and Alloy X750 by temperature. It does not assign the numeric material codes; those are only on PDF page 8.

PDF page 4 (printed page 6), STANDARD TUBING WALL THICKNESS. Letters T/M/H are load-selection names, not part-number characters.

| Cross Section C.S. in | mm | Thin in | Thin mm | Medium in | Medium mm | Heavy in | Heavy mm |
|---|---|---|---|---|---|---|---|
| 0.032 | 0.9 | 0.006 | 0.15 | 0.010 | 0.25 | N/A | N/A |
| 0.063 | 1.6 | 0.010 | 0.25 | 0.012 | 0.30 | 0.014 | 0.36 |
| 0.094 | 2.4 | 0.010 | 0.25 | 0.012 | 0.30 | 0.018 | 0.46 |
| 0.125 | 3.2 | 0.010 | 0.25 | 0.020 | 0.51 | 0.025 | 0.64 |
| 0.156 | 4.0 | — | — | 0.020 | 0.51 | 0.025 | 0.64 |
| 0.188 | 4.8 | — | — | 0.020 | 0.51 | 0.032 | 0.81 |
| 0.250 | 6.4 | 0.025 | 0.64 | 0.032 | 0.81 | 0.049 | 1.24 |

The groove table on PDF page 3 (printed page 7) lists the smallest nominal tubing diameter as `.035 0.9`, while the standard-tubing table lists `0.032` in / `0.9` mm. Do not reconcile these by inventing a code.

For the catalog example, tube size 3/32" corresponds to the 0.094 in / 2.4 mm cross-section row, where 0.012 in is the Medium wall. The worked example itself does not say "Medium".

## 4. Not covered — do not invent

- Metal C-Ring part numbers. MCR 2A has no positional code table.
- Helicoflex HN / HNR / HNV / HND / HNDE jacket-and-orientation codes. Those are not in these three PDFs.
- Any tubing-OD code other than `3`. The label is "Tubing OD (Thirty Seconds)" and the only printed conversion is `3` = 3/32" (2.38mm). Do not publish inch or mm sizes for other tubing-OD digits.
- Metric equivalents other than those printed in the worked example.
- A part-number format for I.D.-controlled O-rings. The catalog says to contact engineering.
- Meaning of the asterisk on diagram `625*`.
- Coating code `C`, or any material, type, or coating code not listed above.
- Wall-thickness letters T, M, H as part-number segments.
- Heat treatment, shape (rectangular, oval, oblong), and groove dimensions as part-number segments. They are discussed in the catalog but are not positions in the commercial specification.
- Diameters above what a 5-digit thousandths field can express. The catalog states diameters up to 300 inches, but it does not show how an OD of 100 inches or more is written. Do not invent extra digits.
- Garlock metallic gaskets (FLEXSEAL, Kammprofile, RTJ). Not in these three PDFs.

Unknown codes should be reported as not listed in MOR 4, not guessed.

## 5. Sample part numbers for tests and the demo

Only one part number is printed in the catalog. Samples 2–7 are constructed only by substituting codes printed on PDF page 8, and they keep tubing-OD code `3`, wall `12`, and OD `03625` from the verbatim example so no unprinted size conversion is required. They are not verbatim catalog examples.

### 1. `U2312-03625SEA` — verbatim, PDF page 8

Also printed as `U2312-03625 SEA` on PDF page 3 (printed page 7).

- Prefix `U`: Metal O-Ring
- Material `2`: Stainless Steel 321
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `SE`: Self-energized on ID
- Coating `A`: Silver .001/.002 (0.03/0.05)

### 2. `U5312-03625SEB` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `5`: Alloy 600
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `SE`: Self-energized on ID
- Coating `B`: Silver .002/.003 (0.05/0.08)

### 3. `U6312-03625PFD` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `6`: Alloy X-750
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `PF`: Pressure Filled
- Coating `D`: Teflon .001/.003 (0.03/0.08)

### 4. `U7312-03625NPE` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `7`: Stainless Steel 304
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `NP`: Not self-energized, not pressure filled
- Coating `E`: Teflon .003/.004 (0.08/0.10)

### 5. `U8312-03625SON` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `8`: Stainless Steel 316
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `SO`: Self-energized on OD
- Coating `N`: None

### 6. `U9312-03625SXT` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `9`: Stainless Steel 347
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `SX`: Self-energized as specified
- Coating `T`: Nickel .001/.002 (0.03/0.05)

### 7. `UX312-03625SEA` — constructed from PDF page 8 tables

- Prefix `U`: Metal O-Ring
- Material `X`: As Specified
- Tubing OD `3`: 3/32" (2.38mm) tube size
- Wall thickness `12`: .012" (0.30mm)
- OD `03625`: 3.625" (92.08mm) OD
- Type `SE`: Self-energized on ID
- Coating `A`: Silver .001/.002 (0.03/0.05)

Demo GIF: use verbatim `U2312-03625SEA` first, then one or two constructed samples such as `U6312-03625PFD` and `U8312-03625SON`.

## 6. Files for CloudAgent

Attach:

- `/workspace/decoder-specs/garlock-decoder-spec.md`
- Garlock Helicoflex Metal O-Rings Catalog Reference MOR 4 (official OEM catalog; PDF not redistributed in this repository)

Optional: `/workspace/decoder-specs/garlock-c-ring.pdf` only to show C-Rings are out of scope. Do not attach the watermarked duplicate unless needed.
