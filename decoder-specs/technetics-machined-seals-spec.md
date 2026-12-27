# Technetics Group machined static metal seals — verified part-number spec

Status: verified from an official Technetics Group catalog. Not built yet.

## Why this target

The live homepage at https://www.metalseal-pn-decoder.com shows a Technetics Group card: "Decoder for HELICOFLEX® and C-Flex seals. Coming Soon."

Official Technetics documents checked for HELICOFLEX and C-FLEX do **not** publish a positional customer part-number code table:

- HELICOFLEX brochure: https://technetics.com/wp-content/uploads/2020/11/TECH_HELICOFLEX-Brochure_v1r3_fnl_low-res.pdf
- HELICOFLEX EMIA brochure: https://technetics.com/wp-content/uploads/2021/02/HELICOFLEX-EMIA-_English_A4_low-res.pdf
- Metal Seals Master Catalog (2020): https://technetics.com/wp-content/uploads/2021/01/MetalSealsMstrCatalog_2020-lo-res.pdf

Those documents use type names such as HN, HNV, HL, HNDE, and product names C-FLEX / O-FLEX / E-FLEX. They do not give a field-by-field ordering code for HELICOFLEX or C-FLEX. Do not invent one.

The official **Machined Static Metal Seals Catalog** does publish ordering part numbers, code tables, and worked examples. That is the verified Technetics decoder target.

## Official catalog

- Title: Machined Static Metal Seals Catalog, Technetics Group
- URL: https://technetics.com/wp-content/uploads/2021/05/Machined-Metal-Seals.pdf
- Reference edition: Technetics Machined Static Metal Seals Catalog (copyrighted OEM manual not redistributed in this repository)
- Contact printed on the catalog: deland@technetics.com, technetics.com
- Ordering pages: catalog pages 17, 18, 19. Material examples: page 12. Coating examples: page 13. Dash tables for 9300/9301 continue on pages 20–21.

## Series covered by the ordering pages

| Series | Catalog description (verbatim sense) |
| --- | --- |
| 1100 | External or bellows type, pressure balanced seal. Recommended for liquid systems. Not recommended above 1,500 psig. Listed as a series number on the page 18 ordering diagram. |
| 8100 | Internal pressure assisted seal recommended for liquid systems, up to 6,000 psi and 1,200°F. |
| 8101 | External version of the 8100 series ("internal or external (8101)"). |
| 9100 | Internal pressure assisted seal for liquid, gaseous or multiple phase systems. "9100 Series for internal pressure". |
| 9101 | "9101 series for external pressure or internal vacuum." |
| 9200 | Pressure assisted seal designed to be interchangeable with metal "O" rings. Page 17 heading: "9200 AND THE 9201 SERIES". |
| 9201 | External version: "internal or external (9201)". |
| 9300 | "9300 for internal pressure". Pressure assisted, up to 10,000 psi, rubber O-ring alternative. |
| 9301 | "9301 for external pressure". |

## Part-number structures

### A. 9200 and 9201 series (catalog page 17)

Printed example:

```
9200-187-10250-12 08-(T)
```

Catalog wording above the example:

> EXAMPLE: 9200 SERIES, 3/16” CROSS SECTION, 10.250” NOMINAL SEAL O.D., CUSTOM 455 MATERIAL, PTFE COATED, PRESSURE TEST

Fields, left to right, as labeled on the diagram:

1. **Series No.** — `9200` in the example. The page heading also covers 9201.
2. **Cross Section Code No.** — `187`
3. **Nominal seal O.D. in thousandths of an inch** — `10250` = 10.250"
4. **Material Code No.** — `12`
5. **Coating Code No.** — `08`
6. **Optional pressure test** — `(T)`

Punctuation note: the page 17 diagram prints a space between the material code `12` and the coating code `08`: `9200-187-10250-12 08-(T)`. Other Technetics examples concatenate material and coating with no space and no hyphen between them (`8100-18-01-03 (T)`, `9300-036-0307`, `8100-24-1201`). A decoder should accept both the spaced 9200 printed form and the concatenated form, and should not treat the space as a different code.

#### Cross section codes (page 17)

| Cross Section (REF) | Cross Section Code Number | A' Seal O.D. Available Size Range |
| --- | --- | --- |
| 1/16 | 062 | .250 to 4.000 |
| 3/32 | 093 | .500 to 8.000 |
| 1/8 | 125 | .750 to 12.000 |
| 5/32 | 156 | 1.000 to 16.000 |
| 3/16 | 187 | 1.500 to 20.000 |
| 1/4 | 250 | 2.000 to 24.000 |

Page 17 notes:

- Cavity surface finish should be 12 – 16 rms for metallic plated seals and 32 rms for PTFE coated seals.
- Cavity O.D. dimensions shown are for systems over 1,500 psi pressure and 400°F temperature.
- Cavity dimensions shown are for uncoated seals. Add plating or coating thickness for proper dimensions.
- Seals may be supplied in any diameter within the range shown. Specify size by ordering information.
- 9200 series seals may be proof pressure and leak tested to customer requirements.

### B. 8100, 8101, 9100, 9101, and 1100 series (catalog page 18)

Printed example:

```
8100-18-01-03 (T)
```

Catalog wording:

> EXAMPLE: 8100 SERIES, DASH, 18 SIZE, INCONEL X-750 MATERIAL, GOLD PLATING (.0003” THICK), PRESSURE TEST

Fields:

1. **Series number** — `8100`. Series numbers listed beside the diagram: 8100, 8101, 9100, 9101, 1100.
2. **Dash size** — `18` (the table prints the dash size as `-18`; the part number omits the leading hyphen on the dash).
3. **Material code** — `01`
4. **Coating code** — `03`
5. **Optional pressure test** — `(T)`

Material and coating are written as a four-digit group `0103`, split by the catalog as material `01` + coating `03`. The example also puts a hyphen before that group: `8100-18-01-03`.

#### Material codes shown on page 18

| Material Code Number | Material |
| --- | --- |
| 01XX | INCONEL X-750 |
| 02XX | A-286 |
| 03XX | INCONEL 718 |

#### Coating codes shown on page 18

| Coating Code Number | Coating | Nominal Thickness |
| --- | --- | --- |
| XX00 | None | |
| XX01 | Silver | .0003" |
| XX02 | Silver | .0010" |
| XX03 | Gold | .0003" |
| XX04 | Gold | .0010" |
| XX08 | PTFE | .0020" |

#### Dash sizes on page 18 (8100/8101/9100/9101/1100 table)

Columns: Dash Size No. | 'A' Seal O.D. | 'B' Cavity O.D. | 'C' Cavity I.D. | 'D' Cavity Height

| Dash | A Seal O.D. | B Cavity O.D. | C Cavity I.D. | D Cavity Height |
| --- | --- | --- | --- | --- |
| -2 | .250 | .254 | .080 | .096 |
| -4 | .343 | .347 | .173 | .096 |
| -5 | .375 | .379 | .205 | .096 |
| -6 | .437 | .441 | .267 | .096 |
| -7 | .500 | .504 | .330 | .096 |
| -8 | .562 | .566 | .392 | .096 |
| -9 | .625 | .629 | .455 | .096 |
| -10 | .687 | .691 | .517 | .096 |
| -11 | .750 | .754 | .580 | .096 |
| -12 | .812 | .816 | .642 | .096 |
| -13 | .875 | .879 | .705 | .096 |
| -14 | .937 | .941 | .767 | .096 |
| -15 | 1.000 | 1.004 | .830 | .096 |
| -16 | 1.062 | 1.066 | .892 | .096 |
| -17 | 1.125 | 1.129 | .955 | .096 |
| -18 | 1.187 | 1.191 | 1.017 | .096 |
| -19 | 1.250 | 1.254 | 1.080 | .096 |
| -20 | 1.312 | 1.316 | 1.142 | .096 |
| -21 | 1.375 | 1.379 | 1.205 | .096 |
| -22 | 1.437 | 1.441 | 1.267 | .096 |
| -23 | 1.500 | 1.504 | 1.330 | .096 |
| -24 | 1.562 | 1.566 | 1.392 | .096 |
| -25 | 1.625 | 1.629 | 1.455 | .096 |
| -26 | 1.687 | 1.691 | 1.517 | .096 |
| -27 | 1.750 | 1.754 | 1.580 | .096 |
| -28 | 1.875 | 1.875 | 1.705 | .096 |
| -29 | 2.000 | 2.004 | 1.830 | .096 |
| -30 | 2.125 | 2.129 | 1.955 | .096 |
| -31 | 2.250 | 2.254 | 2.080 | .096 |
| -32 | 2.375 | 2.379 | 2.205 | .096 |
| -33 | 2.500 | 2.504 | 2.330 | .096 |
| -34 | 2.625 | 2.629 | 2.455 | .096 |
| -35 | 2.750 | 2.754 | 2.580 | .096 |
| -36 | 2.875 | 2.879 | 2.705 | .096 |
| -37 | 3.000 | 3.004 | 2.830 | .096 |
| -38 | 3.125 | 3.129 | 2.955 | .096 |
| -39 | 3.250 | 3.254 | 3.080 | .096 |
| -40 | 3.375 | 3.279 | 3.205 | .096 |
| -41 | 3.500 | 3.504 | 3.330 | .096 |
| -42 | 3.625 | 3.630 | 3.405 | .106 |
| -43 | 3.750 | 3.755 | 3.530 | .106 |
| -44 | 3.875 | 3.880 | 3.655 | .106 |
| -45 | 4.000 | 4.005 | 3.780 | .106 |
| -46 | 4.250 | 4.255 | 4.030 | .106 |
| -47 | 4.500 | 4.505 | 4.280 | .106 |
| -48 | 4.750 | 4.755 | 4.530 | .106 |
| -49 | 5.00 | 5.005 | 4.780 | .106 |
| -50 | 5.250 | 5.255 | 5.030 | .106 |
| -51 | 5.500 | 5.505 | 5.280 | .106 |
| -52 | 5.750 | 5.755 | 5.530 | .106 |
| -53 | 6.000 | 6.005 | 5.780 | .106 |
| -54 | 6.250 | 6.255 | 6.030 | .106 |
| -55 | 6.500 | 6.505 | 6.280 | .106 |
| -56 | 6.750 | 6.755 | 6.530 | .106 |
| -57 | 7.000 | 7.005 | 6.780 | .106 |
| -58 | 7.250 | 7.255 | 7.030 | .106 |
| -59 | 7.500 | 7.505 | 7.280 | .106 |
| -60 | 7.750 | 7.755 | 7.530 | .106 |
| -61 | 8.000 | 8.005 | 7.780 | .106 |
| -62 | 8.250 | 8.255 | 8.030 | .106 |

Notes from the printed table, not corrected:

- There is no dash `-3`.
- Dash `-28`: 'A' Seal O.D. and 'B' Cavity O.D. are both printed `1.875`.
- Dash `-40`: 'B' Cavity O.D. is printed `3.279`, which is smaller than 'A' Seal O.D. `3.375`. Leave the catalog value as printed; do not invent a correction.

### C. 9300 and 9301 series (catalog page 19)

Printed example:

```
9300-036-0307
```

The diagram labels:

1. **Series No.** — `9300`
2. **Seal dash size** — `036`
3. **Material code** — `03`
4. **Coating code** — `07`

No optional `(T)` is shown on this example.

#### Material codes shown on page 19

| Material Code No. | Material |
| --- | --- |
| 01XX | INCONEL X-750 |
| 02XX | A-286 |
| 03XX | INCONEL 718 |
| 04XX | RENE' 41 |
| 05XX | SPECIAL ORDER |
| 06XX | WASPALOY |
| 07XX | 17-4PH |
| 08XX | -NOT USED- |
| 09XX | INCOLOY 909 |
| 10XX | 17-7 PH |
| 11XX | MARAGING STEEL |

Code `12` is **not** in this table. It is identified as Custom 455 only by the examples cited below.

#### Coating codes shown on page 19

| Coating Code No. | Coating | Thickness |
| --- | --- | --- |
| XX00 | None | |
| XX01 | Silver | .0003" |
| XX02 | Silver | .0010" |
| XX03 | Gold | .0003" |
| XX04 | Gold | .0010" |
| XX05 | SPECIAL ORDER | |
| XX06 | Recrystalized Nickel | .0003" |
| XX07 | Recrystalized Nickel | .0010" |
| XX08 | PTFE | .0020" |
| XX09 | (blank) | |
| XX10 | (blank) | |

Catalog spelling is "Recrystalized Nickel".

#### 9300/9301 dash groups (page 19)

| Seal Dash Numbers | 'B' Min Cavity Radial Width | 'L' Cavity Depth | 'R' Max Cavity Corner Radius | 'S' (REF) Seal Radial Width |
| --- | --- | --- | --- | --- |
| 006 thru 036 | .095 | .061/.062 | .010 | .070 |
| 117 thru 159 | .140 | .081/.083 | .015 | .105 |
| 217 thru 284 | .187 | .111/.113 | .020 | .150 |

Dash `036` (page 20): 9300 Series 'A' Cavity O.D. ± .002 = `2.504`; 9301 Series 'A' Cavity I.D. ± .002 = `2.364`.

## Material code 12 = Custom 455

Catalog page 12, under Custom 455:

> Material Code Example: 8100-24-1201

Catalog page 12, under Inconel X-750:

> Material Code Example: 8100-24-0101

Catalog page 17 example text says "CUSTOM 455 MATERIAL" and the part number contains material code `12`.

## Coating examples from catalog page 13

- Gold: `8100-24-0103 – (.0003” thick)` and `8100-24-0104 – ( .0010” thick)`
- Silver: `8100-24-0101 – (.0003” thick)` and `8100-24-0102 – (.0010” thick)`
- PTFE: `8100-24-0108 – (.002” thick)`

## Verified sample part numbers

These five strings are printed in the official catalog. Decoded meanings use only the catalog's own example text or the labeled code tables.

### 1. `9200-187-10250-12 08-(T)`

Source: page 17 ordering example.

Expected decode:

- Series: 9200
- Cross section code 187: 3/16"
- Nominal seal O.D. 10250: 10.250"
- Material code 12: Custom 455
- Coating code 08: PTFE, .0020" (page 19 coating table; page 13 PTFE example uses coating 08)
- Optional pressure test: (T)

### 2. `8100-18-01-03 (T)`

Source: page 18 ordering example.

Expected decode:

- Series: 8100
- Dash size 18: 'A' Seal O.D. 1.187; 'B' Cavity O.D. 1.191; 'C' Cavity I.D. 1.017; 'D' Cavity Height .096
- Material code 01: INCONEL X-750
- Coating code 03: Gold, .0003" thick
- Optional pressure test: (T)

### 3. `8100-24-1201`

Source: page 12, Custom 455 material code example.

Expected decode:

- Series: 8100
- Dash size 24: 'A' Seal O.D. 1.562; 'B' Cavity O.D. 1.566; 'C' Cavity I.D. 1.392; 'D' Cavity Height .096
- Material code 12: Custom 455
- Coating code 01: Silver, .0003"
- No pressure-test suffix printed

### 4. `8100-24-0103`

Source: page 13, gold plating coating code example, (.0003" thick).

Expected decode:

- Series: 8100
- Dash size 24: 'A' Seal O.D. 1.562; 'B' Cavity O.D. 1.566; 'C' Cavity I.D. 1.392; 'D' Cavity Height .096
- Material code 01: INCONEL X-750
- Coating code 03: Gold, .0003" thick
- No pressure-test suffix printed

### 5. `9300-036-0307`

Source: page 19 part number coding example. The catalog does not write a prose expansion next to this string; the decode below follows the diagram labels and the tables on the same page.

Expected decode:

- Series: 9300 (internal pressure)
- Seal dash size 036: 9300 Series 'A' Cavity O.D. 2.504 (page 20). Dash group 006 thru 036.
- Material code 03: INCONEL 718
- Coating code 07: Recrystalized Nickel, .0010"

## Edge cases for implementation

- Do not decode HELICOFLEX or C-FLEX part numbers from this catalog. Those series are not given an ordering-code system here.
- `(T)` is optional and means pressure test, per the page 17 and page 18 example text.
- Accept the spaced 9200 form `9200-187-10250-12 08-(T)` and concatenated material/coating forms.
- Material code `08` is printed `-NOT USED-` on page 19.
- Coating codes `XX09` and `XX10` are printed with blank coating and thickness on page 19. Do not assign a meaning.
- Material code `05` is `SPECIAL ORDER`. Coating code `XX05` is `SPECIAL ORDER`.
- 9201, 8101, 9101, 9301, and 1100 are listed as series numbers, but the worked examples use 9200, 8100, and 9300. Decode a listed series number as that series; do not invent extra suffixes.
- Dash dimensions are inches, as printed.

## Downloaded official files

- Technetics Machined Static Metal Seals Catalog (official OEM catalog; PDF not redistributed in this repository)
- `/workspace/decoder-specs/technetics-metal-seals-master-catalog-2020.pdf`
- `/workspace/decoder-specs/technetics-helicoflex-brochure.pdf`
- `/workspace/decoder-specs/technetics-helicoflex-emia.pdf`
