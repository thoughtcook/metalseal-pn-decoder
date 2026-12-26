/**
 * Garlock Helicoflex Metal O-Rings part-number decoder.
 * Data verified against: Catalog Reference MOR 4 (Commercial O-Ring Specification).
 *
 * Works in both browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GarlockDecoder = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CATALOG_REF = 'MOR 4';
  const SCOPE_NOTE =
    'This decoder covers Garlock Helicoflex Metal O-Rings (Catalog Reference MOR 4). Metal C-Rings (MCR 2A) have no positional code table in the catalog and are out of scope.';
  const OD_NOTE =
    'For I.D.-controlled O-rings, contact Garlock engineering for a part number.';
  const UNLISTED = 'Not listed in MOR 4 — contact engineering.';

  // PDF page 8 materials
  const MATERIALS = {
    '2': 'Stainless Steel 321',
    '5': 'Alloy 600',
    '6': 'Alloy X-750',
    '7': 'Stainless Steel 304',
    '8': 'Stainless Steel 316',
    '9': 'Stainless Steel 347',
    X: 'As Specified',
  };

  // PDF page 8 types + operating guidance from printed pp. 3–4
  const TYPES = {
    SE: {
      name: 'Self-energized on ID',
      guidance:
        'Pressure above 100 PSI (7 bar) and temperature up to 1800°F (982°C). Usually vented on the inner periphery.',
    },
    PF: {
      name: 'Pressure Filled',
      guidance:
        'Filled with inert gas at 600 PSI (41 bar); designed for high pressure and high temperature from 800°F (426°C) to 2000°F (1093°C).',
    },
    NP: {
      name: 'Not self-energized, not pressure filled',
      guidance: 'Vacuum to 100 PSI (7 bar).',
    },
    SO: {
      name: 'Self-energized on OD',
      guidance:
        'Self-energized on the outer periphery. Contact engineering for application limits when not covered by SE/NP/PF guidance.',
    },
    SX: {
      name: 'Self-energized as specified',
      guidance:
        'Self-energizing orientation as specified. Contact engineering for application details.',
    },
  };

  // PDF page 8 coatings (inches and mm as printed)
  const COATINGS = {
    A: {
      name: 'Silver',
      thicknessIn: '.001/.002"',
      thicknessMm: '0.03/0.05 mm',
    },
    B: {
      name: 'Silver',
      thicknessIn: '.002/.003"',
      thicknessMm: '0.05/0.08 mm',
    },
    D: {
      name: 'Teflon',
      thicknessIn: '.001/.003"',
      thicknessMm: '0.03/0.08 mm',
    },
    E: {
      name: 'Teflon',
      thicknessIn: '.003/.004"',
      thicknessMm: '0.08/0.10 mm',
    },
    N: { name: 'None', thicknessIn: null, thicknessMm: null },
    T: {
      name: 'Nickel',
      thicknessIn: '.001/.002"',
      thicknessMm: '0.03/0.05 mm',
    },
  };

  /**
   * Standard tubing OD codes from MOR 4 printed p. 6 table (and page 8 example for code 3).
   * Keys are Tubing OD (Thirty Seconds) digits.
   * wallByLoad values are wall-thickness codes (thousandths, 2 digits).
   */
  const STANDARD_TUBING = {
    '1': {
      fraction: '1/32"',
      inches: 1 / 32,
      inchesDisplay: '0.03125"',
      mm: '0.79',
      tableIn: '0.032',
      tableMm: '0.9',
      wallByLoad: { Thin: '06', Medium: '10', Heavy: null },
    },
    '2': {
      fraction: '1/16"',
      inches: 2 / 32,
      inchesDisplay: '0.0625"',
      mm: '1.59',
      tableIn: '0.063',
      tableMm: '1.6',
      wallByLoad: { Thin: '10', Medium: '12', Heavy: '14' },
    },
    '3': {
      fraction: '3/32"',
      inches: 3 / 32,
      inchesDisplay: '0.09375"',
      // Verbatim catalog example uses 2.38 mm
      mm: '2.38',
      tableIn: '0.094',
      tableMm: '2.4',
      wallByLoad: { Thin: '10', Medium: '12', Heavy: '18' },
    },
    '4': {
      fraction: '1/8"',
      inches: 4 / 32,
      inchesDisplay: '0.125"',
      mm: '3.18',
      tableIn: '0.125',
      tableMm: '3.2',
      wallByLoad: { Thin: '10', Medium: '20', Heavy: '25' },
    },
    '5': {
      fraction: '5/32"',
      inches: 5 / 32,
      inchesDisplay: '0.15625"',
      mm: '3.97',
      tableIn: '0.156',
      tableMm: '4.0',
      wallByLoad: { Thin: null, Medium: '20', Heavy: '25' },
    },
    '6': {
      fraction: '3/16"',
      inches: 6 / 32,
      inchesDisplay: '0.1875"',
      mm: '4.76',
      tableIn: '0.188',
      tableMm: '4.8',
      wallByLoad: { Thin: null, Medium: '20', Heavy: '32' },
    },
    '8': {
      fraction: '1/4"',
      inches: 8 / 32,
      inchesDisplay: '0.250"',
      mm: '6.35',
      tableIn: '0.250',
      tableMm: '6.4',
      wallByLoad: { Thin: '25', Medium: '32', Heavy: '49' },
    },
  };

  // Exact wall mm from MOR 4 printed p. 6 / page 8 example where available
  const WALL_MM = {
    '06': '0.15',
    '10': '0.25',
    '12': '0.30',
    '14': '0.36',
    '18': '0.46',
    '20': '0.51',
    '25': '0.64',
    '32': '0.81',
    '49': '1.24',
  };

  function fail(error) {
    return {
      ok: false,
      error: String(error),
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };
  }

  function simplifyThirtySeconds(d) {
    const n = Number(d);
    if (!Number.isFinite(n) || n < 1 || n > 9) return null;
    // Reduce n/32
    let num = n;
    let den = 32;
    const g = gcd(num, den);
    num /= g;
    den /= g;
    return num + '/' + den + '"';
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function wallInchesDisplay(ww) {
    const n = Number(ww);
    if (!Number.isFinite(n)) return null;
    // Catalog style: .012" (thousandths)
    return '.' + String(n).padStart(3, '0') + '"';
  }

  function wallMmDisplay(ww) {
    const key = String(ww).padStart(2, '0');
    if (Object.prototype.hasOwnProperty.call(WALL_MM, key)) {
      return WALL_MM[key];
    }
    const inches = Number(ww) / 1000;
    if (!Number.isFinite(inches)) return null;
    return (Math.round(inches * 25.4 * 100) / 100).toFixed(2);
  }

  function odFromDigits(digits) {
    // IIFFF → II.FFF inches
    if (!/^\d{5}$/.test(digits)) return null;
    const inches = Number(digits) / 1000;
    if (!Number.isFinite(inches)) return null;
    const inchesDisplay = inches.toFixed(3) + '"';
    // Prefer catalog example mm for 3.625"
    let mm;
    if (digits === '03625') {
      mm = '92.08';
    } else {
      mm = (Math.round(inches * 25.4 * 100) / 100).toFixed(2);
    }
    return { inches: inchesDisplay, mm: mm, value: inches };
  }

  function resolveLoadClass(tubingCode, wallCode) {
    const row = STANDARD_TUBING[tubingCode];
    if (!row) return null;
    const ww = String(wallCode).padStart(2, '0');
    const map = row.wallByLoad;
    if (map.Thin && String(map.Thin).padStart(2, '0') === ww) return 'Thin';
    if (map.Medium && String(map.Medium).padStart(2, '0') === ww) return 'Medium';
    if (map.Heavy && String(map.Heavy).padStart(2, '0') === ww) return 'Heavy';
    return null;
  }

  function resolveTubing(code) {
    const digit = String(code);
    const fraction = simplifyThirtySeconds(digit);
    if (!fraction) return null;

    const std = STANDARD_TUBING[digit];
    if (std) {
      return {
        code: digit,
        fraction: std.fraction,
        inches: std.inchesDisplay,
        mm: std.mm,
        inStandardTable: true,
        note: null,
        tableCrossSectionIn: std.tableIn,
        tableCrossSectionMm: std.tableMm,
      };
    }

    // Codes 7 and 9 (and any other 1–9 not in standard table): computed thirty-seconds
    const inches = Number(digit) / 32;
    const mm = (Math.round(inches * 25.4 * 100) / 100).toFixed(2);
    return {
      code: digit,
      fraction: fraction,
      inches: inches.toFixed(5).replace(/0+$/, '').replace(/\.$/, '') + '"',
      mm: mm,
      inStandardTable: false,
      note:
        'Not in the standard MOR 4 tubing table (printed p. 6 lists cross-sections 1, 2, 3, 4, 5, 6, 8). Value shown is d/32" computed from the Tubing OD (Thirty Seconds) digit.',
      tableCrossSectionIn: null,
      tableCrossSectionMm: null,
    };
  }

  /**
   * Sonkit PN format (identical to Parker/HTMS converters):
   *   TYPE-SIZE-MATERIAL-HT-COATING
   *   SIZE = {OD|ID}{diaMm}*{crossSectionMm}*{wallMm}mm
   *
   * All mapped codes below are taken from verified Parker/HTMS Sonkit converters
   * in parker.html / htms.html — never invented.
   */

  // Garlock MOR 4 type → Parker O-Ring type codes (used as Sonkit type segment)
  const SONKIT_TYPE_MAP = {
    SE: 'OI', // Self-energized on ID ≈ ID vented (Parker OI)
    SO: 'OE', // Self-energized on OD ≈ OD vented (Parker OE)
    PF: 'OP', // Pressure Filled → Parker OP (internal); MOR 4 has no I/E
    NP: 'ON', // Not self-energized ≈ plain / non-vented (Parker ON)
    // SX has no Parker O-Ring equivalent — left unmapped
  };

  // Garlock material digit → Sonkit material names from Parker matMap / HTMS sonkitMatMap
  const SONKIT_MATERIAL_MAP = {
    '2': 'SS321', // Parker 03 / HTMS 3
    '5': 'Alloy600', // Parker 06 / HTMS 4
    '6': 'Alloy750', // Parker 07 (X-750) / HTMS 1
    '7': 'SS304', // Parker 01 / HTMS 5
    '8': 'SS316', // Parker 02 / HTMS 7
    '9': 'SS347', // Parker 04
    // X (As Specified) — no Sonkit code in Parker/HTMS maps
  };

  // Default HT when Garlock has no temper code — same fallback as Parker/HTMS (`|| "AH"`)
  const SONKIT_DEFAULT_HT = 'AH';

  function format2Dec(val) {
    return (Math.round(parseFloat(val) * 100) / 100).toFixed(2);
  }

  /**
   * Convert Garlock coating inches range to Sonkit micron string using the
   * Parker formula: Math.round(inches * 25400).
   * e.g. '.001/.002"' → '25/51'
   */
  function micronsFromInchesRange(thicknessIn) {
    if (!thicknessIn) return null;
    const m = String(thicknessIn).match(/([\d.]+)\s*\/\s*([\d.]+)/);
    if (!m) return null;
    const min = Math.round(parseFloat(m[1]) * 25400);
    const max = Math.round(parseFloat(m[2]) * 25400);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
    return min + '/' + max;
  }

  /**
   * Build Sonkit coating segment from a Garlock coating code + decode fields.
   * Element symbols reuse Parker platingElemMap / HTMS platingElemMap (Ag, Ni, PTFE).
   * None → "00" (Parker/HTMS unplated default). PTFE → "PTFE" with no thickness
   * (Parker T finish). Unlisted codes are passed through (HTMS non-match fallback).
   */
  function sonkitCoatingFromGarlock(coatingCode, coatingListed, thicknessIn) {
    const code = String(coatingCode || '').toUpperCase();
    const unmapped = [];
    let coating = '00';
    const notes = [];

    if (!coatingListed) {
      coating = code || '00';
      unmapped.push({
        segment: 'coating',
        garlockCode: code,
        reason:
          'Coating code is not listed in MOR 4 and has no verified Sonkit plating mapping in Parker/HTMS — confirm with Sonkit.',
      });
      return { coating: coating, unmapped: unmapped, notes: notes };
    }

    if (code === 'N') {
      coating = '00';
    } else if (code === 'D' || code === 'E') {
      // Garlock Teflon → Sonkit PTFE (Parker maps finish T → PTFE, no thickness suffix)
      coating = 'PTFE';
    } else if (code === 'A' || code === 'B') {
      const th = micronsFromInchesRange(thicknessIn);
      coating = th ? 'Ag' + th : 'Ag';
    } else if (code === 'T') {
      const th = micronsFromInchesRange(thicknessIn);
      coating = th ? 'Ni' + th : 'Ni';
    } else {
      coating = code;
      unmapped.push({
        segment: 'coating',
        garlockCode: code,
        reason:
          'No verified Sonkit plating element for this Garlock coating in Parker/HTMS converters — confirm with Sonkit.',
      });
    }

    return { coating: coating, unmapped: unmapped, notes: notes };
  }

  /**
   * Convert a successful decodeGarlock() result into a Sonkit-equivalent PN.
   * Returns { ok, pn, parts, notes, unmapped } or { ok:false, error }.
   */
  function toSonkitPN(decoded) {
    if (!decoded || !decoded.ok) {
      return {
        ok: false,
        error: (decoded && decoded.error) || 'Decode a valid Garlock MOR 4 part number first.',
      };
    }

    const notes = [];
    const unmapped = [];

    // 1. TYPE
    let sonkitType;
    const typeCode = decoded.typeCode;
    if (Object.prototype.hasOwnProperty.call(SONKIT_TYPE_MAP, typeCode)) {
      sonkitType = SONKIT_TYPE_MAP[typeCode];
      if (typeCode === 'PF') {
        notes.push(
          'Garlock PF (Pressure Filled) mapped to Parker/Sonkit OP (pressure filled, internal). MOR 4 does not specify internal vs external — confirm if OR is required.'
        );
      }
    } else if (typeCode === 'SX') {
      sonkitType = 'SX';
      unmapped.push({
        segment: 'type',
        garlockCode: 'SX',
        reason:
          'Garlock SX (self-energized as specified) has no verified Parker/Sonkit O-Ring type (OI/ON/OP/OE/OM/OR) — confirm with Sonkit.',
      });
    } else {
      sonkitType = typeCode || '?';
      unmapped.push({
        segment: 'type',
        garlockCode: typeCode,
        reason:
          'Type code has no verified Sonkit/Parker O-Ring mapping — confirm with Sonkit.',
      });
    }

    // 2. SIZE — MOR 4 always encodes OD (not ID). Keep OD even when type maps to OE,
    // because Parker would label E-types as ID but Garlock only publishes OD.
    const diaMm = format2Dec(decoded.odMm);
    const crossMm = format2Dec(decoded.tubingOdMm);
    const wallMm = format2Dec(decoded.wallMm);
    const diaType = 'OD';
    if (sonkitType === 'OE') {
      notes.push(
        'Size uses OD because MOR 4 encodes Metal O-Ring OD only (I.D.-controlled rings require Garlock engineering). Parker OE Sonkit PNs typically use ID.'
      );
    }
    let sizeStr = diaType + diaMm + '*' + crossMm;
    if (wallMm && wallMm !== 'NaN') sizeStr += '*' + wallMm;
    sizeStr += 'mm';

    // 3. MATERIAL
    let sonkitMat;
    const matCode = decoded.materialCode;
    if (Object.prototype.hasOwnProperty.call(SONKIT_MATERIAL_MAP, matCode)) {
      sonkitMat = SONKIT_MATERIAL_MAP[matCode];
    } else if (matCode === 'X') {
      // Parker fallback for known-but-unmapped materials: strip spaces from name
      sonkitMat = 'AsSpecified';
      unmapped.push({
        segment: 'material',
        garlockCode: 'X',
        reason:
          'Garlock X (As Specified) has no Sonkit material code in Parker/HTMS maps — confirm alloy with Sonkit.',
      });
    } else if (!decoded.materialListed) {
      // HTMS fallback: pass through raw code when unmapped
      sonkitMat = String(matCode);
      unmapped.push({
        segment: 'material',
        garlockCode: matCode,
        reason:
          'Material code is not listed in MOR 4 and has no verified Sonkit material name — confirm with Sonkit.',
      });
    } else {
      sonkitMat = String(decoded.material || matCode).replace(/\s+/g, '') || 'Unknown';
      unmapped.push({
        segment: 'material',
        garlockCode: matCode,
        reason:
          'Material has no verified Sonkit name in Parker/HTMS maps — confirm with Sonkit.',
      });
    }

    // 4. HT — Garlock MOR 4 has no heat-treatment digit
    const sonkitHT = SONKIT_DEFAULT_HT;
    notes.push(
      'Heat treatment defaults to AH (Parker/HTMS fallback when temper is absent); Garlock MOR 4 does not encode HT.'
    );

    // 5. COATING
    const coat = sonkitCoatingFromGarlock(
      decoded.coatingCode,
      decoded.coatingListed,
      decoded.coatingThicknessIn
    );
    const sonkitCoating = coat.coating;
    unmapped.push.apply(unmapped, coat.unmapped);
    notes.push.apply(notes, coat.notes);

    const pn =
      sonkitType + '-' + sizeStr + '-' + sonkitMat + '-' + sonkitHT + '-' + sonkitCoating;

    return {
      ok: true,
      pn: pn,
      parts: {
        type: sonkitType,
        size: sizeStr,
        material: sonkitMat,
        ht: sonkitHT,
        coating: sonkitCoating,
      },
      notes: notes,
      unmapped: unmapped,
      garlockCanonical: decoded.canonical,
    };
  }

  /**
   * Convenience: decode a Garlock PN string and convert to Sonkit equivalent.
   */
  function generateSonkitPN(partNumber) {
    const decoded = decodeGarlock(partNumber);
    if (!decoded.ok) {
      return { ok: false, error: decoded.error, decode: decoded };
    }
    const converted = toSonkitPN(decoded);
    converted.decode = decoded;
    return converted;
  }

  function decodeGarlock(partNumber) {
    if (partNumber == null) {
      return fail('Please enter a Garlock Helicoflex Metal O-Ring part number (MOR 4).');
    }
    const raw = String(partNumber).trim();
    if (!raw) {
      return fail('Please enter a Garlock Helicoflex Metal O-Ring part number (MOR 4).');
    }

    const normalized = raw.toUpperCase().replace(/\s+/g, ' ').trim();

    // U + material + tubing OD digit + wall(2) + - + OD(5) + optional space + type(2) + coating(1)
    const re = /^U(.)([1-9])(\d{2})-(\d{5})\s*([A-Z]{2})([A-Z])$/;
    const m = normalized.match(re);
    if (!m) {
      return fail(
        'Invalid MOR 4 format. Expected: U + Material + Tubing OD + Wall + - + OD + Type + Coating, e.g. U2312-03625SEA or U2312-03625 SEA.'
      );
    }

    const materialCode = m[1];
    const tubingOdCode = m[2];
    const wallCode = m[3];
    const odCode = m[4];
    const typeCode = m[5];
    const coatingCode = m[6];

    const canonical =
      'U' + materialCode + tubingOdCode + wallCode + '-' + odCode + typeCode + coatingCode;

    // Material
    let materialListed = Object.prototype.hasOwnProperty.call(MATERIALS, materialCode);
    let material = materialListed ? MATERIALS[materialCode] : null;
    let materialNote = materialListed ? null : UNLISTED;

    // Tubing OD
    const tubing = resolveTubing(tubingOdCode);
    if (!tubing) {
      return fail('Invalid tubing OD digit (expected 1–9, thirty-seconds of an inch).');
    }

    // Wall thickness
    const wallInches = wallInchesDisplay(wallCode);
    const wallMm = wallMmDisplay(wallCode);
    if (!wallInches || !wallMm) {
      return fail('Invalid wall thickness (expected 2 digits, thousandths of an inch).');
    }
    const loadClass = resolveLoadClass(tubingOdCode, wallCode);

    // OD
    const od = odFromDigits(odCode);
    if (!od) {
      return fail('Invalid Metal O-Ring OD (expected 5 digits: inches + thousandths).');
    }

    // Type
    let typeListed = Object.prototype.hasOwnProperty.call(TYPES, typeCode);
    let type = typeListed ? TYPES[typeCode].name : null;
    let typeGuidance = typeListed ? TYPES[typeCode].guidance : null;
    let typeNote = typeListed ? null : UNLISTED;

    // Coating
    let coatingListed = Object.prototype.hasOwnProperty.call(COATINGS, coatingCode);
    let coating = coatingListed ? COATINGS[coatingCode].name : null;
    let coatingThicknessIn = coatingListed ? COATINGS[coatingCode].thicknessIn : null;
    let coatingThicknessMm = coatingListed ? COATINGS[coatingCode].thicknessMm : null;
    let coatingNote = coatingListed ? null : UNLISTED;

    return {
      ok: true,
      canonical: canonical,
      input: raw,
      prefix: 'U',
      prefixName: 'Metal O-Ring',
      materialCode: materialCode,
      material: materialListed ? material : UNLISTED,
      materialListed: materialListed,
      materialNote: materialNote,
      tubingOdCode: tubingOdCode,
      tubingOdFraction: tubing.fraction,
      tubingOdInches: tubing.inches,
      tubingOdMm: tubing.mm,
      tubingOdInStandardTable: tubing.inStandardTable,
      tubingOdNote: tubing.note,
      tubingTableCrossSectionIn: tubing.tableCrossSectionIn,
      tubingTableCrossSectionMm: tubing.tableCrossSectionMm,
      wallCode: wallCode,
      wallInches: wallInches,
      wallMm: wallMm,
      loadClass: loadClass,
      odCode: odCode,
      odInches: od.inches,
      odMm: od.mm,
      odNote: OD_NOTE,
      typeCode: typeCode,
      type: typeListed ? type : UNLISTED,
      typeListed: typeListed,
      typeGuidance: typeGuidance || UNLISTED,
      typeNote: typeNote,
      coatingCode: coatingCode,
      coating: coatingListed ? coating : UNLISTED,
      coatingListed: coatingListed,
      coatingThicknessIn: coatingThicknessIn,
      coatingThicknessMm: coatingThicknessMm,
      coatingNote: coatingNote,
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };
  }

  return {
    decodeGarlock: decodeGarlock,
    toSonkitPN: toSonkitPN,
    generateSonkitPN: generateSonkitPN,
    SONKIT_TYPE_MAP: SONKIT_TYPE_MAP,
    SONKIT_MATERIAL_MAP: SONKIT_MATERIAL_MAP,
    SONKIT_DEFAULT_HT: SONKIT_DEFAULT_HT,
    CATALOG_REF: CATALOG_REF,
    MATERIALS: MATERIALS,
    TYPES: TYPES,
    COATINGS: COATINGS,
    STANDARD_TUBING: STANDARD_TUBING,
  };
});
