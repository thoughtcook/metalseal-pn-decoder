/**
 * Trelleborg Wills Rings® part-number decoder.
 * Data verified against: Wills Rings®, Trelleborg Sealing Solutions,
 * Edition April 2025, Version 9900247GBGA0425 (Tables 19–20 & 24–25).
 *
 * Zero fabrication: every code/table/example comes from the verified catalog spec.
 * Works in both browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TrelleborgDecoder = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CATALOG_REF =
    'Trelleborg Sealing Solutions — Wills Rings®, Edition April 2025, Version 9900247GBGA0425';
  const SCOPE_NOTE =
    'Covers Wills Rings O (MOT/MOV/MOW) and Wills Rings C (MCX/MCY), metric and inch systems (Tables 19–20 & 24–25). Metric diameters above 999.9 mm are out of scope (no printed encoding). G↔R conversions are not computed.';
  const UNLISTED = 'Not listed in Wills Rings® Tables 19–20 / 24–25 — contact Customer Solution Center.';

  const TYPES = {
    MOT: {
      design: 'O',
      name: 'Gas filled (nitrogen)',
      pressure: 'Internal and external pressure sealing',
      guidance: 'Wills Rings O — gas filled with nitrogen. The most frequently used Wills Rings.',
    },
    MOV: {
      design: 'O',
      name: 'Pressure vented ID',
      pressure: 'Internal pressure',
      guidance: 'Wills Rings O — system pressure actuated through vent holes on the inside diameter.',
    },
    MOW: {
      design: 'O',
      name: 'Pressure vented OD',
      pressure: 'External pressure',
      guidance: 'Wills Rings O — vent holes on the outside diameter.',
    },
    MCX: {
      design: 'C',
      name: 'C-Ring, internal pressure',
      pressure: 'Internal pressure',
      guidance: 'Wills Rings C — internal pressure; sized to outside diameter Øda.',
    },
    MCY: {
      design: 'C',
      name: 'C-Ring, external pressure',
      pressure: 'External pressure',
      guidance:
        'Wills Rings C — external pressure; sized to inside diameter Ødi (page 12). Inch S/L decode as ring diameter; catalog note applies for external-pressure sizing.',
    },
  };

  // Tables 19 & 24 — Wills Rings O free height / wall
  const WALL_O = {
    A: { wallClass: 'Standard', freeHMm: 1.59, wallMm: 0.36, freeHIn: '.063', wallIn: '.014' },
    B: { wallClass: 'Standard', freeHMm: 2.38, wallMm: 0.46, freeHIn: '.094', wallIn: '.018' },
    C: { wallClass: 'Standard', freeHMm: 3.18, wallMm: 0.51, freeHIn: '.125', wallIn: '.020' },
    D: { wallClass: 'Standard', freeHMm: 3.97, wallMm: 0.64, freeHIn: '.156', wallIn: '.025' },
    E: { wallClass: 'Standard', freeHMm: 4.76, wallMm: 0.81, freeHIn: '.187', wallIn: '.032' },
    F: {
      wallClass: 'Standard',
      freeHMm: 6.35,
      wallMm: 1.02,
      freeHIn: '.250',
      wallIn: '.040',
      inconel600WallMm: 0.81,
      inconel600WallIn: '.032',
    },
    K: { wallClass: 'Thin', freeHMm: 1.59, wallMm: 0.25, freeHIn: '.063', wallIn: '.010' },
    L: { wallClass: 'Thin', freeHMm: 2.38, wallMm: 0.25, freeHIn: '.094', wallIn: '.010' },
    M: { wallClass: 'Thin', freeHMm: 3.18, wallMm: 0.25, freeHIn: '.125', wallIn: '.010' },
    N: { wallClass: 'Thin', freeHMm: 3.97, wallMm: 0.25, freeHIn: '.156', wallIn: '.010' },
    O: { wallClass: 'Thin', freeHMm: 4.76, wallMm: 0.25, freeHIn: '.187', wallIn: '.010' },
    P: { wallClass: 'Thin', freeHMm: 6.35, wallMm: 0.51, freeHIn: '.250', wallIn: '.020' },
  };

  // Tables 20 & 25 — Wills Rings C free height / wall (no standard-wall F)
  const WALL_C = {
    A: { wallClass: 'Standard', freeHMm: 1.59, wallMm: 0.25, freeHIn: '.063', wallIn: '.010' },
    B: { wallClass: 'Standard', freeHMm: 2.38, wallMm: 0.38, freeHIn: '.094', wallIn: '.015' },
    C: { wallClass: 'Standard', freeHMm: 3.18, wallMm: 0.51, freeHIn: '.125', wallIn: '.020' },
    D: { wallClass: 'Standard', freeHMm: 3.97, wallMm: 0.61, freeHIn: '.156', wallIn: '.024' },
    E: { wallClass: 'Standard', freeHMm: 4.76, wallMm: 0.76, freeHIn: '.187', wallIn: '.030' },
    K: { wallClass: 'Thin', freeHMm: 1.59, wallMm: 0.15, freeHIn: '.063', wallIn: '.006' },
    L: { wallClass: 'Thin', freeHMm: 2.38, wallMm: 0.25, freeHIn: '.094', wallIn: '.010' },
    M: { wallClass: 'Thin', freeHMm: 3.18, wallMm: 0.38, freeHIn: '.125', wallIn: '.015' },
    N: { wallClass: 'Thin', freeHMm: 3.97, wallMm: 0.41, freeHIn: '.156', wallIn: '.016' },
    O: { wallClass: 'Thin', freeHMm: 4.76, wallMm: 0.51, freeHIn: '.187', wallIn: '.020' },
    P: { wallClass: 'Thin', freeHMm: 6.35, wallMm: 0.64, freeHIn: '.250', wallIn: '.025' },
  };

  const DIAMETER_OPTIONS = {
    G: {
      system: 'metric',
      name: 'Groove diameter × 10',
      detailO: 'Groove outside diameter Ød7 × 10',
      detailC: 'Groove diameter Ød7 or Ød8 × 10',
    },
    R: {
      system: 'metric',
      name: 'Ring diameter × 10',
      detailO: 'Ring outside diameter Øda × 10',
      detailC: 'Ring diameter Øda or Ødi × 10',
    },
    S: {
      system: 'inch',
      name: 'Ring diameter (small, ≤9.999")',
      detailO: 'Ring outside diameter Øda to three decimal places',
      detailC: 'Ring outside diameter Øda to three decimal places',
    },
    L: {
      system: 'inch',
      name: 'Ring diameter (large, ≥10.000")',
      detailO: 'Ring outside diameter Øda to two decimal places',
      detailC: 'Ring outside diameter Øda to two decimal places',
    },
  };

  const QUALITY_O = {
    '-': 'Standard Quality',
    K: 'X-Ray required',
    A: 'Aerospace use',
  };

  const QUALITY_C = {
    '-': 'Standard Quality',
    A: 'Aerospace use',
  };

  const MATERIALS_O = {
    H: { name: 'Stainless Steel AISI 316L (1.4435)', maxTemp: '800 °C / 1,475 °F' },
    E: { name: 'Stainless Steel AISI 321 (1.4541)', maxTemp: '800 °C / 1,475 °F' },
    M: { name: 'Inconel® 600', maxTemp: '850 °C / 1,550 °F' },
  };

  const MATERIALS_C = {
    N: { name: 'Inconel® X750', maxTemp: '750 °C / 1,375 °F' },
    L: { name: 'Inconel® 718', maxTemp: '750 °C / 1,375 °F' },
  };

  // Table 4 — plating (O allows Q/R/U/S; C allows R/U/S only)
  const PLATINGS = {
    Q: {
      name: 'Nickel',
      thicknessMm: '0.025–0.038',
      thicknessIn: '0.001–0.0015',
      temperature: '1,200 °C / 2,200 °F',
      comment: 'Nickel plating requires activation at +400 °C (+752 °F) or higher before full sealing performance is achieved.',
      layers: null,
      oOnly: true,
      minMm: 0.025,
      maxMm: 0.038,
    },
    R: {
      name: 'Silver',
      thicknessMm: '0.025–0.038',
      thicknessIn: '0.001–0.0015',
      temperature: '800 °C / 1,475 °F',
      comment: '1 layer silver',
      layers: 1,
      oOnly: false,
      minMm: 0.025,
      maxMm: 0.038,
    },
    U: {
      name: 'Silver',
      thicknessMm: '0.050–0.063',
      thicknessIn: '0.002–0.0025',
      temperature: '800 °C / 1,475 °F',
      comment: '2 layers silver',
      layers: 2,
      oOnly: false,
      minMm: 0.05,
      maxMm: 0.063,
    },
    S: {
      name: 'Silver',
      thicknessMm: '0.075–0.088',
      thicknessIn: '0.003–0.0035',
      temperature: '800 °C / 1,475 °F',
      comment: '3 layers silver',
      layers: 3,
      oOnly: false,
      minMm: 0.075,
      maxMm: 0.088,
    },
  };

  const TREATMENTS = {
    '1': 'Work hardened',
    '2': 'Standard age hardened (short cycle)',
    '3': 'Age hardened (long cycle)',
    '4': 'Solution annealed and age hardened (Inconel® X750 only)',
    '5': 'Heat treatment to NACE MR0175 (Inconel® 718 only)',
  };

  /**
   * Sonkit PN format (identical to Parker/HTMS/Garlock converters):
   *   TYPE-SIZE-MATERIAL-HT-COATING
   * Type map: Johnny-confirmed for MOT/MOV/MOW; CI/CE proposed from Parker/HTMS pages.
   */
  const SONKIT_TYPE_MAP = {
    MOT: 'OGI',
    MOV: 'OVI',
    MOW: 'OVE',
    MCX: 'CI',
    MCY: 'CE',
  };

  // Exact Sonkit material names from Parker matMap / HTMS sonkitMatMap
  const SONKIT_MATERIAL_MAP = {
    E: 'SS321', // AISI 321 — Parker 03 / HTMS 3
    M: 'Alloy600', // Inconel 600 — Parker 06 / HTMS 4
    N: 'Alloy750', // Inconel X750 — Parker 07 / HTMS 1
    L: 'Alloy718', // Inconel 718 — Parker 14 / HTMS 2
    // H = AISI 316L — no exact SS316L token in Parker/HTMS maps (only SS316)
  };

  // Wills C treatment → Sonkit HT (Parker htMap / HTMS htMap verified tokens only)
  const SONKIT_HT_MAP = {
    '1': 'WH', // Work hardened — Parker 1 / HTMS 1
    '2': 'AH', // Standard age hardened — Parker 2 / HTMS 2
    // '3' Age hardened (long cycle) — no exact Sonkit token (HTMS 3 = Soft Annealing)
    '4': 'SAAH', // Solution annealed & age hardened — Parker 6 → SAAH
    '5': 'NACE', // NACE MR0175 — Parker 8 → NACE
  };

  const SONKIT_DEFAULT_HT = 'AH';

  function fail(error) {
    return {
      ok: false,
      error: String(error),
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };
  }

  function format2Dec(val) {
    return (Math.round(parseFloat(val) * 100) / 100).toFixed(2);
  }

  function formatMm(val, digits) {
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return n.toFixed(digits);
  }

  /**
   * Normalize input: collapse spaces, uppercase letters; keep hyphen / underscore.
   * Preferred-size table forms like "MOT A R0150-1_R" become MOTAR0150-1_R.
   */
  function normalizeInput(raw) {
    return String(raw)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
  }

  /**
   * Parse Wills Rings PN into segments.
   * Accepts standard-quality hyphen, K/A quality, omitted plating, and material placeholder _.
   */
  function parsePartNumber(normalized) {
    // Metric O: MOT|MOV|MOW + wall + G|R + 4digits + quality + 1 + material + optional plating
    // Metric C: MCX|MCY + wall + G|R + 4digits + quality + 1 + material + optional plating + treatment
    // Inch O/C: same with S|L instead of G|R
    const re =
      /^(MOT|MOV|MOW|MCX|MCY)([A-P])([GRLS])(\d{4})([-KA])(1)([HELNM_])([QRUS]?)([1-5]?)$/;
    const m = normalized.match(re);
    if (!m) return null;

    const typeCode = m[1];
    const wallCode = m[2];
    const diaOption = m[3];
    const diaDigits = m[4];
    const qualityCode = m[5];
    const characteristic = m[6];
    const materialCode = m[7];
    const platingCode = m[8] || '';
    const treatmentCode = m[9] || '';

    const design = TYPES[typeCode] ? TYPES[typeCode].design : null;
    const isO = design === 'O';
    const isC = design === 'C';

    // Structural validation that regex alone cannot enforce
    if (isO && treatmentCode) return { error: 'Treatment digit is only valid on Wills Rings C (MCX/MCY).' };
    if (isC && !treatmentCode) {
      return { error: 'Wills Rings C requires a treatment code (1–5) after material/plating.' };
    }
    if (isO && !/^[GRLS]$/.test(diaOption)) return { error: 'Invalid diameter option.' };
    if (isC && !/^[GRLS]$/.test(diaOption)) return { error: 'Invalid diameter option.' };

    // Metric vs inch option letter constraints
    const isMetricOption = diaOption === 'G' || diaOption === 'R';
    const isInchOption = diaOption === 'S' || diaOption === 'L';
    if (!isMetricOption && !isInchOption) {
      return { error: 'Diameter option must be G/R (metric) or S/L (inch).' };
    }

    return {
      typeCode: typeCode,
      wallCode: wallCode,
      diaOption: diaOption,
      diaDigits: diaDigits,
      qualityCode: qualityCode,
      characteristic: characteristic,
      materialCode: materialCode,
      platingCode: platingCode,
      treatmentCode: treatmentCode,
      design: design,
      isO: isO,
      isC: isC,
      isMetric: isMetricOption,
      isInch: isInchOption,
    };
  }

  /**
   * Accept standard-quality numbers typed without the hyphen when unambiguous.
   * e.g. MOTCG10001HS → MOTCG1000-1HS (quality position would be digit 1 of "1HS"
   * which is invalid; insert hyphen before characteristic 1).
   *
   * Rule from spec: accept missing hyphen only if remaining length is unambiguous.
   */
  function insertMissingStandardHyphen(normalized) {
    // Already has quality char in place
    if (/^(MOT|MOV|MOW|MCX|MCY)[A-P][GRLS]\d{4}[-KA]/.test(normalized)) {
      return normalized;
    }
    // Pattern without quality: type+wall+opt+dddd + 1 + material + optional plating [+ treatment]
    const m = normalized.match(
      /^(MOT|MOV|MOW|MCX|MCY)([A-P])([GRLS])(\d{4})(1)([HELNM_])([QRUS]?)([1-5]?)$/
    );
    if (!m) return normalized;
    return m[1] + m[2] + m[3] + m[4] + '-' + m[5] + m[6] + m[7] + m[8];
  }

  function decodeDiameter(diaOption, diaDigits) {
    const digits = Number(diaDigits);
    if (!Number.isFinite(digits) || diaDigits.length !== 4) {
      return { error: 'Seal diameter must be exactly 4 digits.' };
    }

    if (diaOption === 'G' || diaOption === 'R') {
      // Metric: diameter × 10, up to 999.9
      const mm = digits / 10;
      if (mm > 999.9) {
        return {
          error:
            'Metric diameters above 999.9 mm are not covered by the printed part-number system (4 digits × 10).',
        };
      }
      return {
        value: mm,
        displayMm: formatMm(mm, 2) + ' mm',
        displayIn: null,
        unit: 'mm',
        encoded: diaOption + diaDigits,
      };
    }

    if (diaOption === 'S') {
      // Three decimal places: S1000 = 1.000 inch
      const inches = digits / 1000;
      return {
        value: inches,
        displayIn: inches.toFixed(3) + '"',
        displayMm: format2Dec(inches * 25.4) + ' mm',
        unit: 'in',
        encoded: diaOption + diaDigits,
      };
    }

    if (diaOption === 'L') {
      // Two decimal places: L1000 = 10.00 inch (catalog: 10.000)
      const inches = digits / 100;
      return {
        value: inches,
        displayIn: inches.toFixed(3) + '"',
        displayMm: format2Dec(inches * 25.4) + ' mm',
        unit: 'in',
        encoded: diaOption + diaDigits,
      };
    }

    return { error: 'Unknown diameter option letter.' };
  }

  function resolveWall(design, wallCode, materialCode) {
    const table = design === 'O' ? WALL_O : WALL_C;
    if (!Object.prototype.hasOwnProperty.call(table, wallCode)) {
      return null;
    }
    const row = table[wallCode];
    let wallMm = row.wallMm;
    let wallIn = row.wallIn;
    let note = null;
    // Page 24/28: wall thickness reduced for Inconel 600 on code F
    if (wallCode === 'F' && materialCode === 'M' && row.inconel600WallMm != null) {
      wallMm = row.inconel600WallMm;
      wallIn = row.inconel600WallIn;
      note =
        'Wall thickness 0.81 mm / 0.032" for Inconel® 600 material (Tables 16/21 footnote).';
    }
    return {
      code: wallCode,
      wallClass: row.wallClass,
      freeHMm: row.freeHMm,
      freeHIn: row.freeHIn,
      wallMm: wallMm,
      wallIn: wallIn,
      note: note,
    };
  }

  function buildCanonical(parsed) {
    return (
      parsed.typeCode +
      parsed.wallCode +
      parsed.diaOption +
      parsed.diaDigits +
      parsed.qualityCode +
      parsed.characteristic +
      parsed.materialCode +
      (parsed.platingCode || '') +
      (parsed.treatmentCode || '')
    );
  }

  function decodeTrelleborg(partNumber) {
    if (partNumber == null) {
      return fail('Please enter a Trelleborg Wills Rings® part number.');
    }
    const raw = String(partNumber).trim();
    if (!raw) {
      return fail('Please enter a Trelleborg Wills Rings® part number.');
    }

    let normalized = normalizeInput(raw);
    normalized = insertMissingStandardHyphen(normalized);

    const parsedOrErr = parsePartNumber(normalized);
    if (!parsedOrErr) {
      return fail(
        'Invalid Wills Rings® format. Expected MOT/MOV/MOW/MCX/MCY + wall + G|R|S|L + 4 digits + quality (-|K|A) + 1 + material + optional plating [+ C treatment], e.g. MOTCG1000-1HS or MCXCG1500-1NU2.'
      );
    }
    if (parsedOrErr.error) {
      return fail(parsedOrErr.error);
    }
    const parsed = parsedOrErr;

    const typeInfo = TYPES[parsed.typeCode];
    if (!typeInfo) {
      return fail('Unknown seal type prefix.');
    }

    // Diameter option vs design system
    const diaOpt = DIAMETER_OPTIONS[parsed.diaOption];
    if (!diaOpt) {
      return fail('Unknown diameter option letter (expected G/R metric or S/L inch).');
    }

    // Wall code
    const wall = resolveWall(parsed.design, parsed.wallCode, parsed.materialCode);
    if (!wall) {
      if (parsed.isC && parsed.wallCode === 'F') {
        return fail(
          'Wills Rings C has no standard-wall code F (Tables 17/20/22/25). Use thin-wall P for 6.35 mm / 0.250".'
        );
      }
      return fail(
        'Free-height/wall code ' +
          parsed.wallCode +
          ' is not listed for Wills Rings ' +
          parsed.design +
          '.'
      );
    }

    // Diameter
    const dia = decodeDiameter(parsed.diaOption, parsed.diaDigits);
    if (dia.error) return fail(dia.error);

    // Quality
    const qualityTable = parsed.isO ? QUALITY_O : QUALITY_C;
    let qualityListed = Object.prototype.hasOwnProperty.call(qualityTable, parsed.qualityCode);
    if (parsed.isC && parsed.qualityCode === 'K') {
      qualityListed = false;
    }
    if (!qualityListed) {
      return fail(
        'Quality code "' +
          parsed.qualityCode +
          '" is not listed for Wills Rings ' +
          parsed.design +
          ' (O: -/K/A; C: -/A only — K is not listed for C).'
      );
    }
    const qualityName = qualityTable[parsed.qualityCode];

    // Characteristic number
    if (parsed.characteristic !== '1') {
      return fail('Characteristic number must be 1 (Standard). No other value is printed.');
    }

    // Material
    const matTable = parsed.isO ? MATERIALS_O : MATERIALS_C;
    let materialPlaceholder = parsed.materialCode === '_';
    let materialListed = !materialPlaceholder && Object.prototype.hasOwnProperty.call(matTable, parsed.materialCode);
    let materialName = null;
    let materialMaxTemp = null;
    let materialNote = null;
    if (materialPlaceholder) {
      materialName = 'not specified (placeholder)';
      materialNote =
        'Underscore "_" in preferred-size tables is a material placeholder, not a code.';
      materialListed = false;
    } else if (!materialListed) {
      return fail(
        'Material code "' +
          parsed.materialCode +
          '" is not listed for Wills Rings ' +
          parsed.design +
          ' (O: H/E/M; C: L/N).'
      );
    } else {
      materialName = matTable[parsed.materialCode].name;
      materialMaxTemp = matTable[parsed.materialCode].maxTemp;
    }

    // Re-resolve wall after material known (Inconel 600 + F)
    const wallFinal = resolveWall(
      parsed.design,
      parsed.wallCode,
      materialPlaceholder ? null : parsed.materialCode
    );

    // Plating
    let platingListed = true;
    let platingName = 'Non-plated';
    let platingThicknessMm = null;
    let platingThicknessIn = null;
    let platingComment = 'Plating letter omitted = non-plated (no "no plating" code is printed).';
    let platingNote = null;
    let platingMinMm = null;
    let platingMaxMm = null;

    if (parsed.platingCode) {
      const p = PLATINGS[parsed.platingCode];
      if (!p) {
        return fail('Plating code "' + parsed.platingCode + '" is not listed in Table 4.');
      }
      if (parsed.isC && p.oOnly) {
        platingListed = false;
        platingName = p.name;
        platingThicknessMm = p.thicknessMm;
        platingThicknessIn = p.thicknessIn;
        platingComment = p.comment;
        platingNote =
          'Nickel plating Q is listed for Wills Rings O only (Tables 19/24). C-ring Tables 20/25 list R/U/S (silver) only — flag and confirm.';
        platingMinMm = p.minMm;
        platingMaxMm = p.maxMm;
      } else {
        platingListed = true;
        platingName = p.name;
        platingThicknessMm = p.thicknessMm;
        platingThicknessIn = p.thicknessIn;
        platingComment = p.comment;
        platingMinMm = p.minMm;
        platingMaxMm = p.maxMm;
        platingNote = null;
      }
    }

    // Treatment (C only)
    let treatmentListed = true;
    let treatmentName = null;
    let treatmentNote = null;
    if (parsed.isC) {
      if (!Object.prototype.hasOwnProperty.call(TREATMENTS, parsed.treatmentCode)) {
        return fail('Treatment code must be 1–5 (Tables 20 & 25).');
      }
      treatmentName = TREATMENTS[parsed.treatmentCode];
      treatmentListed = true;
      if (parsed.treatmentCode === '4' && parsed.materialCode !== 'N' && !materialPlaceholder) {
        treatmentNote =
          'Treatment 4 is specified for Inconel® X750 only (Tables 20/25 note).';
      }
      if (parsed.treatmentCode === '5' && parsed.materialCode !== 'L' && !materialPlaceholder) {
        treatmentNote =
          'Treatment 5 is specified for Inconel® 718 / NACE MR0175 only (page 8 note).';
      }
    }

    const diaMeaning =
      parsed.design === 'O'
        ? diaOpt.detailO
        : diaOpt.detailC;

    let diameterRole = 'ring';
    if (parsed.diaOption === 'G') diameterRole = 'groove';
    else if (parsed.diaOption === 'R' || parsed.diaOption === 'S' || parsed.diaOption === 'L') {
      diameterRole = 'ring';
    }

    let diameterNote = null;
    if (parsed.typeCode === 'MCY' && (parsed.diaOption === 'S' || parsed.diaOption === 'L')) {
      diameterNote =
        'External-pressure C-rings are sized to the inside diameter (page 12). Inch S/L are decoded as ring diameter per Table 25; groove dimensions are not computed.';
    }
    if (parsed.diaOption === 'G' || parsed.diaOption === 'R') {
      // Do not recompute G↔R
      diameterNote = (diameterNote ? diameterNote + ' ' : '') +
        'Encoded diameter shown exactly as in the part number; G↔R conversion is not computed (depends on CTCV / plating layers; catalog rounding is inconsistent).';
    }

    const canonical = buildCanonical(parsed);

    return {
      ok: true,
      canonical: canonical,
      input: raw,
      typeCode: parsed.typeCode,
      typeName: typeInfo.name,
      typeDesign: parsed.design,
      typePressure: typeInfo.pressure,
      typeGuidance: typeInfo.guidance,
      wallCode: wallFinal.code,
      wallClass: wallFinal.wallClass,
      freeHeightMm: formatMm(wallFinal.freeHMm, 2),
      freeHeightIn: wallFinal.freeHIn + '"',
      wallMm: formatMm(wallFinal.wallMm, 2),
      wallIn: wallFinal.wallIn + '"',
      wallNote: wallFinal.note,
      diaOption: parsed.diaOption,
      diaOptionName: diaOpt.name,
      diaOptionDetail: diaMeaning,
      diaDigits: parsed.diaDigits,
      diameterEncoded: dia.encoded,
      diameterValue: dia.value,
      diameterDisplayMm: dia.displayMm,
      diameterDisplayIn: dia.displayIn,
      diameterUnit: dia.unit,
      diameterRole: diameterRole,
      diameterNote: diameterNote,
      system: parsed.isMetric ? 'metric' : 'inch',
      qualityCode: parsed.qualityCode,
      qualityName: qualityName,
      qualityListed: qualityListed,
      characteristic: parsed.characteristic,
      characteristicName: 'Standard',
      materialCode: parsed.materialCode,
      material: materialName,
      materialListed: materialListed,
      materialMaxTemp: materialMaxTemp,
      materialNote: materialNote,
      materialPlaceholder: materialPlaceholder,
      platingCode: parsed.platingCode || '',
      plating: platingName,
      platingListed: platingListed,
      platingThicknessMm: platingThicknessMm,
      platingThicknessIn: platingThicknessIn,
      platingComment: platingComment,
      platingNote: platingNote,
      platingMinMm: platingMinMm,
      platingMaxMm: platingMaxMm,
      treatmentCode: parsed.treatmentCode || '',
      treatment: treatmentName,
      treatmentListed: treatmentListed,
      treatmentNote: treatmentNote,
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };
  }

  function micronsFromMmRange(minMm, maxMm) {
    if (minMm == null || maxMm == null) return null;
    const min = Math.round(Number(minMm) * 1000);
    const max = Math.round(Number(maxMm) * 1000);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
    return min + '/' + max;
  }

  function sonkitCoatingFromWills(decoded) {
    const unmapped = [];
    const notes = [];
    const code = String(decoded.platingCode || '').toUpperCase();

    if (!code) {
      return { coating: '00', unmapped: unmapped, notes: notes };
    }

    if (!decoded.platingListed) {
      unmapped.push({
        segment: 'coating',
        willsCode: code,
        reason:
          'Plating code is not a standard Wills Rings C listing (or unlisted) — confirm Sonkit plating with Johnny/Sonkit.',
      });
      return { coating: code, unmapped: unmapped, notes: notes };
    }

    const th = micronsFromMmRange(decoded.platingMinMm, decoded.platingMaxMm);
    if (code === 'Q') {
      return { coating: th ? 'Ni' + th : 'Ni', unmapped: unmapped, notes: notes };
    }
    if (code === 'R' || code === 'U' || code === 'S') {
      return { coating: th ? 'Ag' + th : 'Ag', unmapped: unmapped, notes: notes };
    }

    unmapped.push({
      segment: 'coating',
      willsCode: code,
      reason: 'No verified Sonkit plating element for this Wills Rings plating code — confirm with Sonkit.',
    });
    return { coating: code, unmapped: unmapped, notes: notes };
  }

  function toSonkitPN(decoded) {
    if (!decoded || !decoded.ok) {
      return {
        ok: false,
        error: (decoded && decoded.error) || 'Decode a valid Wills Rings® part number first.',
      };
    }

    const notes = [];
    const unmapped = [];

    // 1. TYPE
    let sonkitType;
    const typeCode = decoded.typeCode;
    if (Object.prototype.hasOwnProperty.call(SONKIT_TYPE_MAP, typeCode)) {
      sonkitType = SONKIT_TYPE_MAP[typeCode];
      if (typeCode === 'MCX' || typeCode === 'MCY') {
        notes.push(
          'Sonkit C-ring type ' +
            sonkitType +
            ' is proposed from Parker/HTMS convention (CI/CE) — not yet confirmed by Johnny for Wills Rings®.'
        );
      }
    } else {
      sonkitType = typeCode || '?';
      unmapped.push({
        segment: 'type',
        willsCode: typeCode,
        reason: 'No verified Sonkit type mapping — confirm with Sonkit.',
      });
    }

    // 2. SIZE
    // diaType: External types (CE, OVE) → ID; others → OD (Parker/HTMS pattern: type includes "E")
    let diaType = 'OD';
    if (sonkitType === 'CE' || sonkitType === 'OVE') {
      diaType = 'ID';
    }

    let diaMm;
    if (decoded.diameterUnit === 'mm') {
      diaMm = format2Dec(decoded.diameterValue);
    } else {
      diaMm = format2Dec(decoded.diameterValue * 25.4);
    }

    if (decoded.diameterRole === 'groove') {
      unmapped.push({
        segment: 'size',
        willsCode: decoded.diameterEncoded,
        reason:
          'Diameter option G encodes groove diameter (Ød7/Ød8), not ring OD/ID. Sonkit SIZE uses the encoded groove value as pass-through — confirm ring dimension with Sonkit; G↔R is not converted.',
      });
    }

    const crossMm = format2Dec(decoded.freeHeightMm);
    const wallMm = format2Dec(decoded.wallMm);
    let sizeStr = diaType + diaMm + '*' + crossMm;
    if (wallMm && wallMm !== 'NaN') sizeStr += '*' + wallMm;
    sizeStr += 'mm';

    // 3. MATERIAL
    let sonkitMat;
    const matCode = decoded.materialCode;
    if (decoded.materialPlaceholder) {
      sonkitMat = '_';
      unmapped.push({
        segment: 'material',
        willsCode: '_',
        reason: 'Material placeholder — specify alloy before ordering a Sonkit equivalent.',
      });
    } else if (Object.prototype.hasOwnProperty.call(SONKIT_MATERIAL_MAP, matCode)) {
      sonkitMat = SONKIT_MATERIAL_MAP[matCode];
    } else if (matCode === 'H') {
      // AISI 316L — Parker/HTMS maps only list SS316, not SS316L
      sonkitMat = 'SS316L';
      unmapped.push({
        segment: 'material',
        willsCode: 'H',
        reason:
          'Wills Rings H is AISI 316L (1.4435). Parker/HTMS Sonkit maps list SS316 only — SS316L is a pass-through; confirm with Johnny/Sonkit.',
      });
    } else {
      sonkitMat = String(decoded.material || matCode).replace(/\s+/g, '') || 'Unknown';
      unmapped.push({
        segment: 'material',
        willsCode: matCode,
        reason: 'No verified Sonkit material name in Parker/HTMS maps — confirm with Sonkit.',
      });
    }

    // 4. HT
    let sonkitHT;
    if (decoded.typeDesign === 'C' && decoded.treatmentCode) {
      if (Object.prototype.hasOwnProperty.call(SONKIT_HT_MAP, decoded.treatmentCode)) {
        sonkitHT = SONKIT_HT_MAP[decoded.treatmentCode];
      } else {
        sonkitHT = String(decoded.treatmentCode);
        unmapped.push({
          segment: 'ht',
          willsCode: decoded.treatmentCode,
          reason:
            'Treatment ' +
            decoded.treatmentCode +
            ' (' +
            (decoded.treatment || '') +
            ') has no exact Sonkit HT token in Parker/HTMS maps — passed through; confirm with Sonkit.',
        });
      }
    } else {
      sonkitHT = SONKIT_DEFAULT_HT;
      notes.push(
        'Heat treatment defaults to AH (Parker/HTMS fallback); Wills Rings O does not encode a treatment digit.'
      );
    }

    // 5. COATING
    const coat = sonkitCoatingFromWills(decoded);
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
      willsCanonical: decoded.canonical,
    };
  }

  function generateSonkitPN(partNumber) {
    const decoded = decodeTrelleborg(partNumber);
    if (!decoded.ok) {
      return { ok: false, error: decoded.error, decode: decoded };
    }
    const converted = toSonkitPN(decoded);
    converted.decode = decoded;
    return converted;
  }

  return {
    decodeTrelleborg: decodeTrelleborg,
    toSonkitPN: toSonkitPN,
    generateSonkitPN: generateSonkitPN,
    CATALOG_REF: CATALOG_REF,
    SCOPE_NOTE: SCOPE_NOTE,
    TYPES: TYPES,
    WALL_O: WALL_O,
    WALL_C: WALL_C,
    MATERIALS_O: MATERIALS_O,
    MATERIALS_C: MATERIALS_C,
    PLATINGS: PLATINGS,
    TREATMENTS: TREATMENTS,
    QUALITY_O: QUALITY_O,
    QUALITY_C: QUALITY_C,
    DIAMETER_OPTIONS: DIAMETER_OPTIONS,
    SONKIT_TYPE_MAP: SONKIT_TYPE_MAP,
    SONKIT_MATERIAL_MAP: SONKIT_MATERIAL_MAP,
    SONKIT_HT_MAP: SONKIT_HT_MAP,
    SONKIT_DEFAULT_HT: SONKIT_DEFAULT_HT,
  };
});
