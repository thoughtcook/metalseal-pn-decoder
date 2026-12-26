/**
 * Eaton Resilient Metallic Seals part-number decoder.
 * Data verified against: Eaton Aerospace Group — Resilient Metallic Seals,
 * Form No. TF100-35D (October 2013).
 *
 * Zero fabrication: every code/table/example comes from the verified catalog spec.
 * Works in both browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  var tablesFactory;
  if (typeof module === 'object' && module.exports) {
    tablesFactory = require('./eaton-tables.js');
    module.exports = factory(tablesFactory);
  } else {
    root.EatonDecoder = factory(root.EatonTables);
  }
})(typeof self !== 'undefined' ? self : this, function (EatonTables) {
  'use strict';

  var CATALOG_REF =
    'Eaton Aerospace Group — Resilient Metallic Seals, Form No. TF100-35D (October 2013)';
  var SCOPE_NOTE =
    'Covers C-Seals 61/62/63, E-Seals 66/67/68/69, and partial Boss C-Seal series 80. Special 8, U-Plex, Microplex, Twist-Flex, and Wave-Seal have no segmented part-number system in TF100-35D.';
  var CUSTOM_SONKIT_NOTE =
    'Custom / non-standard Sonkit equivalent — send decoded spec for engineering cross-reference';
  var MATERIAL_5_NOTE =
    'Not defined in TF100-35D material table (confirm with Eaton)';

  var SERIES = EatonTables.series;
  var SERIES80 = EatonTables.series80;

  // Sonkit type maps (Johnny-confirmed review on PR #8):
  // 61→CI, 62→CA, 63→CE, 66/68→WI, 67/69→WE (W-Seal), 80→BI.
  // Parker Wire Rings map to OWI/OWE in Sonkit (WI/WE are reserved for W-Seal).
  var C_SEAL_TYPES = {
    '61': {
      family: 'C-Seal',
      name: 'Face type, internal pressure',
      pressure: 'Internal',
      sonkitType: 'CI',
      sonkitPressure: 'internal',
    },
    '62': {
      family: 'C-Seal',
      name: 'Radial type',
      pressure: 'Internal or external (depends on installation orientation)',
      sonkitType: 'CA',
      sonkitPressure: 'axial',
    },
    '63': {
      family: 'C-Seal',
      name: 'Face type, external pressure',
      pressure: 'External',
      sonkitType: 'CE',
      sonkitPressure: 'external',
    },
  };

  var E_SEAL_TYPES = {
    '66': {
      family: 'E-Seal',
      name: 'Standard internal pressure face type',
      pressure: 'Internal',
      highFlex: false,
      sonkitType: 'WI',
      sonkitLabel: 'W-Seal (internal)',
    },
    '67': {
      family: 'E-Seal',
      name: 'Standard external pressure face type',
      pressure: 'External',
      highFlex: false,
      sonkitType: 'WE',
      sonkitLabel: 'W-Seal (external)',
    },
    '68': {
      family: 'E-Seal',
      name: 'High-flex internal pressure face type',
      pressure: 'Internal',
      highFlex: true,
      sonkitType: 'WI',
      sonkitLabel: 'W-Seal (internal)',
    },
    '69': {
      family: 'E-Seal',
      name: 'High-flex external pressure face type',
      pressure: 'External',
      highFlex: true,
      sonkitType: 'WE',
      sonkitLabel: 'W-Seal (external)',
    },
  };

  var BOSS_SONKIT_TYPE = 'BI';

  var C_FREE_HEIGHT = {
    '2': { label: '1/16"', inches: 0.0625 },
    '3': { label: '3/32"', inches: 0.09375 },
    '4': { label: '1/8"', inches: 0.125 },
    '5': { label: '3/16"', inches: 0.1875 },
    '6': { label: '1/4"', inches: 0.25 },
  };

  var C_THICKNESS_HEAT = {
    A: { thicknessClass: 'Standard Thickness', heatTreat: 'None', thinner: false },
    R: { thicknessClass: 'Standard Thickness', heatTreat: 'Full', thinner: false },
    B: { thicknessClass: 'Thinner than Standard', heatTreat: 'None', thinner: true },
    S: { thicknessClass: 'Thinner than Standard', heatTreat: 'Full', thinner: true },
  };

  // Thickness applies to Ø dash numbers greater than 0007 (printed p. 10).
  var C_THICKNESS_IN = {
    '2': { standard: 0.01, thinner: 0.007 },
    '3': { standard: 0.015, thinner: 0.01 },
    '4': { standard: 0.015, thinner: 0.01 },
    '5': { standard: 0.02, thinner: 0.015 },
    '6': { standard: 0.025, thinner: 0.02 },
  };

  var SERIES62_AXIAL = {
    '2': { sealAxialGMax: 0.058, cavityAxialHMin: 0.062 },
    '3': { sealAxialGMax: 0.085, cavityAxialHMin: 0.093 },
    '4': { sealAxialGMax: 0.11, cavityAxialHMin: 0.12 },
    '5': { sealAxialGMax: 0.16, cavityAxialHMin: 0.175 },
    '6': { sealAxialGMax: 0.22, cavityAxialHMin: 0.24 },
  };

  var E_FREE_HEIGHT = {
    '3': {
      label: '3/32"',
      std: { freeH: 0.102, freeHTol: 0.002, thickness: 0.01, thicknessTol: 0.001 },
      highFlex: { freeH: 0.108, freeHTol: 0.005, thickness: 0.0095, thicknessTol: 0.001 },
    },
    '4': {
      label: '1/8"',
      std: { freeH: 0.132, freeHTol: 0.003, thickness: 0.015, thicknessTol: 0.001 },
      highFlex: { freeH: 0.14, freeHTol: 0.005, thickness: 0.012, thicknessTol: 0.001 },
    },
    '5': {
      label: '3/16"',
      std: { freeH: 0.218, freeHTol: 0.005, thickness: 0.015, thicknessTol: 0.001 },
      highFlex: null,
    },
  };

  var C_MATERIALS = {
    '9': {
      name: 'Inconel 718',
      tempNote: '+1000°F < T ≤ +1200°F (+538°C < T ≤ +649°C)',
      defined: true,
    },
  };

  var E_MATERIALS = {
    '9': {
      name: 'Inconel 718',
      tempNote: '+1000°F < T < +1200°F (+649°C)',
      defined: true,
    },
    W: {
      name: 'Waspaloy',
      tempNote: '+1200°F < T < +1400°F (+760°C)',
      defined: true,
    },
  };

  // C-Seal plating (printed p. 10). Unplated catalog symbol is Ø (U+00D8).
  var C_PLATINGS = {
    'Ø': {
      name: 'None (unplated)',
      thinIn: null,
      thickIn: null,
      spec: null,
      knoop: 'Reference Only',
      onlyOption: true,
    },
    '1': {
      name: 'Silver (thin)',
      thinIn: '0.0005–0.0015',
      thickIn: null,
      micron: '12.7–38.1',
      spec: 'AMS 2411',
      knoop: '40-65',
    },
    X: {
      name: 'Silver (thick)',
      thinIn: null,
      thickIn: '0.0015–0.0025',
      micron: '38.1–63.5',
      spec: 'AMS 2411',
      knoop: '40-65',
    },
    '2': {
      name: 'Gold (thin)',
      thinIn: '0.0003–0.0008',
      thickIn: null,
      micron: '7.6–20.3',
      spec: 'MIL-G-45204',
      knoop: '40-75',
    },
    Y: {
      name: 'Gold (thick)',
      thinIn: null,
      thickIn: '0.0007–0.0012',
      micron: '17.8–30.5',
      spec: 'MIL-G-45204',
      knoop: '40-75',
    },
    N: {
      name: 'Nickel (thin)',
      thinIn: '0.0005–0.002',
      thickIn: null,
      micron: '12.7–50.8',
      spec: 'AMS 2424',
      knoop: '90-100',
    },
    '5': {
      name: 'Nickel (thick)',
      thinIn: null,
      thickIn: '0.0015–0.003',
      micron: '38.1–76.2',
      spec: 'AMS 2424',
      knoop: '90-100',
    },
    '6': {
      name: 'Lead (thin)',
      thinIn: '0.001–0.0025',
      thickIn: null,
      micron: '25.4–63.5',
      spec: 'AMS 2414',
      knoop: '15 or lower',
    },
    P: {
      name: 'Lead (thick)',
      thinIn: null,
      thickIn: '0.002–0.004',
      micron: '50.8–101.6',
      spec: 'AMS 2414',
      knoop: '15 or lower',
    },
    F: {
      name: 'Special Silver + Gold',
      thinIn: '0.0015–0.0025 silver (AMS 2410) PLUS 0.0003–0.0008 gold (MIL-G-45204)',
      thickIn: null,
      micron: null,
      spec: 'Eaton spec 0900',
      knoop: '39-45',
      onlyOption: true,
    },
  };

  function toMM(inches) {
    return Math.round(inches * 25.4 * 1000) / 1000;
  }

  function formatIn(val) {
    if (val == null || !Number.isFinite(val)) return null;
    return (Math.round(val * 1000) / 1000).toFixed(3);
  }

  function formatMm(valIn) {
    if (valIn == null || !Number.isFinite(valIn)) return null;
    return toMM(valIn).toFixed(2);
  }

  function format2Dec(val) {
    if (val == null || !Number.isFinite(Number(val))) return null;
    return (Math.round(Number(val) * 100) / 100).toFixed(2);
  }

  function normalizeInput(raw) {
    return String(raw)
      .trim()
      .replace(/[\u2010-\u2015\u2212]/g, '-') // hyphens / en / em dashes
      .replace(/\s+/g, '')
      .toUpperCase()
      // Preserve Ø (U+00D8) through uppercasing (Ø uppercases to itself)
      .replace(/Ø/g, 'Ø');
  }

  function fail(error, extra) {
    var out = {
      ok: false,
      error: String(error),
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        out[k] = extra[k];
      });
    }
    return out;
  }

  function lookupDash(series, dash, freeHeight) {
    var table = SERIES[series];
    if (!table) return { ok: false, reason: 'Unknown series table' };
    var row = table[dash];
    if (!row) {
      return { ok: false, reason: 'Dash ' + dash + ' is not listed in Series ' + series + ' diameter table' };
    }
    var fh = row.byFreeHeight[freeHeight];
    if (!fh) {
      return {
        ok: false,
        reason:
          'Free height ' +
          freeHeight +
          ' is not tabulated for dash ' +
          dash +
          ' on Series ' +
          series +
          ' (*** / unavailable)',
        row: row,
        unavailable: true,
      };
    }
    return { ok: true, row: row, dims: fh };
  }

  function resolveCPlating(code) {
    var notes = [];
    var canon = code;
    if (code === '0') {
      canon = 'Ø';
      notes.push(
        'Keyboard digit 0 accepted as unplated; catalog plating symbol on TF100-35D p. 10 is Ø (U+00D8).'
      );
    }
    var plating = C_PLATINGS[canon];
    if (!plating) {
      return { ok: false, error: 'Unknown C-Seal plating code "' + code + '"' };
    }
    return { ok: true, code: canon, inputCode: code, plating: plating, notes: notes };
  }

  function resolveEPlating(code) {
    var notes = [];
    var canon = '0';
    if (code === '0' || code === 'O' || code === 'Ø') {
      if (code === 'O') {
        notes.push(
          'Catalog prose lists unplated as letter O; the printed example uses digit 0. Displaying digit 0.'
        );
      } else if (code === 'Ø') {
        notes.push(
          'Ø accepted as unplated for E-Seals; TF100-35D E-Seal example uses digit 0 (prose also mentions O).'
        );
      }
      return {
        ok: true,
        code: canon,
        inputCode: code,
        plating: { name: 'None (unplated)', onlyOption: true },
        notes: notes,
      };
    }
    return { ok: false, error: 'E-Seal plating must be unplated (0 / O / Ø); got "' + code + '"' };
  }

  function resolveMaterial(code, family) {
    if (code === '5') {
      return {
        ok: true,
        code: '5',
        defined: false,
        name: MATERIAL_5_NOTE,
        tempNote: null,
        warning: MATERIAL_5_NOTE,
      };
    }
    var table = family === 'E' ? E_MATERIALS : C_MATERIALS;
    var mat = table[code];
    if (!mat) {
      return {
        ok: false,
        error:
          'Material code "' +
          code +
          '" is not defined in the TF100-35D ' +
          (family === 'E' ? 'E-Seal' : 'C-Seal') +
          ' material table',
      };
    }
    return {
      ok: true,
      code: code,
      defined: true,
      name: mat.name,
      tempNote: mat.tempNote,
      warning: null,
    };
  }

  function decodeCSeal(normalized) {
    // Accept Ø or 0 in plating position. Catalog requires trailing -C.
    var re = /^(61|62|63)([2-6])([ABRS])([0-9A-Z])([0-9A-ZXYNPFØ])-(\d{4})-C$/;
    var m = normalized.match(re);
    if (!m) {
      return fail(
        'Invalid C-Seal format. Expected: SS H T M P - DDDD - C (e.g. 614A91-0036-C). Catalog code must be -C.'
      );
    }

    var series = m[1];
    var freeHeight = m[2];
    var thickHeat = m[3];
    var materialCode = m[4];
    var platingCode = m[5];
    var dash = m[6];

    var typeInfo = C_SEAL_TYPES[series];
    var fhInfo = C_FREE_HEIGHT[freeHeight];
    var thInfo = C_THICKNESS_HEAT[thickHeat];
    if (!typeInfo || !fhInfo || !thInfo) {
      return fail('Unrecognized C-Seal segment in ' + normalized);
    }

    var mat = resolveMaterial(materialCode, 'C');
    if (!mat.ok) return fail(mat.error);

    var plate = resolveCPlating(platingCode);
    if (!plate.ok) return fail(plate.error);

    var lookup = lookupDash(series, dash, freeHeight);
    var warnings = [];
    var notes = plate.notes.slice();

    if (mat.warning) warnings.push(mat.warning);

    var thicknessIn = null;
    var thicknessNote = null;
    var thickTable = C_THICKNESS_IN[freeHeight];
    if (thickTable) {
      var dashNum = parseInt(dash, 10);
      if (dashNum <= 7 && (freeHeight === '2' || freeHeight === '3')) {
        thicknessNote =
          'For dash numbers 0007 and smaller at 1/16" and 3/32" free height, consult factory for thickness.';
      } else {
        thicknessIn = thInfo.thinner ? thickTable.thinner : thickTable.standard;
      }
    }

    var canonical =
      series + freeHeight + thickHeat + materialCode + plate.code + '-' + dash + '-C';

    var result = {
      ok: lookup.ok,
      family: 'C-Seal',
      series: series,
      typeCode: series,
      typeName: typeInfo.name,
      pressure: typeInfo.pressure,
      freeHeightCode: freeHeight,
      freeHeightLabel: fhInfo.label,
      freeHeightIn: fhInfo.inches,
      freeHeightMm: toMM(fhInfo.inches),
      thicknessHeatCode: thickHeat,
      thicknessClass: thInfo.thicknessClass,
      heatTreat: thInfo.heatTreat,
      materialCode: materialCode,
      material: mat.name,
      materialDefined: mat.defined,
      materialTempNote: mat.tempNote,
      platingCode: plate.code,
      platingInputCode: plate.inputCode,
      plating: plate.plating.name,
      platingSpec: plate.plating.spec || null,
      platingThinIn: plate.plating.thinIn || null,
      platingThickIn: plate.plating.thickIn || null,
      platingMicron: plate.plating.micron || null,
      platingKnoop: plate.plating.knoop || null,
      dash: dash,
      catalogCode: 'C',
      canonical: canonical,
      thicknessIn: thicknessIn,
      thicknessMm: thicknessIn != null ? toMM(thicknessIn) : null,
      thicknessNote: thicknessNote,
      dashAvailable: lookup.ok,
      dashUnavailable: !!(lookup.unavailable),
      cavityIdIn: lookup.row ? lookup.row.cavityId : null,
      sealIdIn: lookup.row ? lookup.row.sealId : null,
      cavityOdIn: lookup.ok ? lookup.dims.cavity : null,
      sealOdIn: lookup.ok ? lookup.dims.seal : null,
      cavityIdMm: lookup.row ? toMM(lookup.row.cavityId) : null,
      sealIdMm: lookup.row ? toMM(lookup.row.sealId) : null,
      cavityOdMm: lookup.ok ? toMM(lookup.dims.cavity) : null,
      sealOdMm: lookup.ok ? toMM(lookup.dims.seal) : null,
      warnings: warnings,
      notes: notes,
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
      // Johnny-confirmed: 61→CI, 62→CA, 63→CE when dash lookup succeeds.
      sonkitEligible: !!lookup.ok,
    };

    if (series === '62' && SERIES62_AXIAL[freeHeight]) {
      result.sealAxialGMaxIn = SERIES62_AXIAL[freeHeight].sealAxialGMax;
      result.cavityAxialHMinIn = SERIES62_AXIAL[freeHeight].cavityAxialHMin;
      notes.push('Series 62 recommends Inconel X-750 to minimize compression loads (no material code assigned on p. 15).');
    }

    if (!lookup.ok) {
      result.error = lookup.reason;
      // Still return structured partial decode (ok:false) so UI can show segments.
      result.partial = true;
    }

    return result;
  }

  function decodeESeal(normalized) {
    var re = /^(66|67|68|69)([345])-([9W])([0OØ])-(\d{4})-C$/;
    var m = normalized.match(re);
    if (!m) {
      return fail(
        'Invalid E-Seal format. Expected: SS H - M P - DDDD - C (e.g. 664-90-0036-C). Catalog code must be -C.'
      );
    }

    var series = m[1];
    var freeHeight = m[2];
    var materialCode = m[3];
    var platingCode = m[4];
    var dash = m[5];

    var typeInfo = E_SEAL_TYPES[series];
    var fhInfo = E_FREE_HEIGHT[freeHeight];
    if (!typeInfo || !fhInfo) {
      return fail('Unrecognized E-Seal segment in ' + normalized);
    }

    if (typeInfo.highFlex && freeHeight === '5') {
      return fail('Free height code 5 (3/16") is N/A on high-flex Series 68/69.');
    }

    var dimBlock = typeInfo.highFlex ? fhInfo.highFlex : fhInfo.std;
    if (!dimBlock) {
      return fail('Free height ' + freeHeight + ' has no tabulated dimensions for Series ' + series);
    }

    var mat = resolveMaterial(materialCode, 'E');
    if (!mat.ok) return fail(mat.error);

    var plate = resolveEPlating(platingCode);
    if (!plate.ok) return fail(plate.error);

    var lookup = lookupDash(series, dash, freeHeight);
    var warnings = [];
    var notes = plate.notes.slice();
    if (mat.warning) warnings.push(mat.warning);

    var canonical = series + freeHeight + '-' + materialCode + plate.code + '-' + dash + '-C';

    var result = {
      ok: lookup.ok,
      family: 'E-Seal',
      series: series,
      typeCode: series,
      typeName: typeInfo.name,
      pressure: typeInfo.pressure,
      highFlex: typeInfo.highFlex,
      freeHeightCode: freeHeight,
      freeHeightLabel: fhInfo.label,
      freeHeightIn: dimBlock.freeH,
      freeHeightTolIn: dimBlock.freeHTol,
      freeHeightMm: toMM(dimBlock.freeH),
      thicknessIn: dimBlock.thickness,
      thicknessTolIn: dimBlock.thicknessTol,
      thicknessMm: toMM(dimBlock.thickness),
      thicknessNote: 'Thicknesses are prior to forming (TF100-35D).',
      materialCode: materialCode,
      material: mat.name,
      materialDefined: mat.defined,
      materialTempNote: mat.tempNote,
      platingCode: plate.code,
      platingInputCode: plate.inputCode,
      plating: plate.plating.name,
      dash: dash,
      catalogCode: 'C',
      canonical: canonical,
      dashAvailable: lookup.ok,
      dashUnavailable: !!(lookup.unavailable),
      cavityIdIn: lookup.row ? lookup.row.cavityId : null,
      sealIdIn: lookup.row ? lookup.row.sealId : null,
      cavityOdIn: lookup.ok ? lookup.dims.cavity : null,
      sealOdIn: lookup.ok ? lookup.dims.seal : null,
      cavityIdMm: lookup.row ? toMM(lookup.row.cavityId) : null,
      sealIdMm: lookup.row ? toMM(lookup.row.sealId) : null,
      cavityOdMm: lookup.ok ? toMM(lookup.dims.cavity) : null,
      sealOdMm: lookup.ok ? toMM(lookup.dims.seal) : null,
      warnings: warnings,
      notes: notes,
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
      // Johnny-confirmed: E-Seals → Sonkit W-Seal (WI internal / WE external).
      sonkitEligible: !!lookup.ok,
    };

    if (!lookup.ok) {
      result.error = lookup.reason;
      result.partial = true;
    }

    return result;
  }

  function decodeBoss80(normalized) {
    // Example: 801A51-0036-C — 1A unlabeled; material may be 5; plating from p.10; dash must be in table.
    var re = /^80(.{2})([0-9A-Z])([0-9A-ZXYNPFØ])-(\d{4})-C$/;
    var m = normalized.match(re);
    if (!m) {
      return fail(
        'Invalid Boss C-Seal format. Expected Series 80 pattern like 801A51-0008-C (partial decode per TF100-35D p. 19).'
      );
    }

    var unlabeled = m[1];
    var materialCode = m[2];
    var platingCode = m[3];
    var dash = m[4];

    var mat = resolveMaterial(materialCode, 'C');
    // Material 5 handled; other unknown materials still flagged.
    if (!mat.ok && materialCode !== '5') {
      // Still allow unknown with warning for boss partial decode except empty
      mat = {
        ok: true,
        code: materialCode,
        defined: false,
        name: 'Not defined in TF100-35D material table (confirm with Eaton)',
        tempNote: null,
        warning: 'Material code "' + materialCode + '" is not defined in the TF100-35D C-Seal material table.',
      };
    }

    var plate = resolveCPlating(platingCode);
    if (!plate.ok) return fail(plate.error);

    var row = SERIES80[dash] || null;
    var warnings = [];
    var notes = plate.notes.slice();
    notes.push(
      'Segment "' +
        unlabeled +
        '" (characters after 80 before material) is unlabeled in TF100-35D — do not decode as free height / heat treat without Eaton confirmation.'
    );
    if (mat.warning) warnings.push(mat.warning);
    if (materialCode === '5') {
      notes.push(
        'Boss page recommends Inconel X-750 nearby but does not print "5 = Inconel X-750".'
      );
    }

    var canonical = '80' + unlabeled + materialCode + plate.code + '-' + dash + '-C';
    var result = {
      ok: !!row,
      family: 'Boss C-Seal',
      series: '80',
      typeCode: '80',
      typeName: 'Boss C-Seal for AS5202 (AS4395) fittings and AND 10050 bosses',
      pressure: 'Boss application',
      unlabeledSegment: unlabeled,
      unlabeledNote:
        '1A (or equivalent) is unlabeled in TF100-35D; Boss free heights in the table are 0.046 and 0.062, not C-Seal codes 2–6.',
      materialCode: materialCode,
      material: mat.name,
      materialDefined: mat.defined,
      platingCode: plate.code,
      platingInputCode: plate.inputCode,
      plating: plate.plating.name,
      platingSpec: plate.plating.spec || null,
      platingThinIn: plate.plating.thinIn || null,
      platingThickIn: plate.plating.thickIn || null,
      platingMicron: plate.plating.micron || null,
      dash: dash,
      catalogCode: 'C',
      canonical: canonical,
      dashAvailable: !!row,
      dashUnavailable: !row,
      warnings: warnings,
      notes: notes,
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
      // Johnny-confirmed: Boss 80 → BI when dash is in the Series 80 table.
      sonkitEligible: !!row,
      torqueNote: row ? 'Min. torque values based on seals made from Inconel X-750.' : null,
    };

    if (row) {
      result.bossSize = row.bossSize;
      result.sealOdIn = row.od;
      result.sealIdIn = row.id;
      result.freeHeightIn = row.fh;
      result.minLinerIdIn = row.minLinerId;
      result.thicknessIn = row.thickness;
      result.minTorqueInLbs = row.minTorqueInLbs;
      result.sealOdMm = toMM(row.od);
      result.sealIdMm = toMM(row.id);
      result.freeHeightMm = toMM(row.fh);
      result.thicknessMm = toMM(row.thickness);
    } else {
      result.error =
        'Dash ' + dash + ' is not listed in the Series 80 Boss C-Seal table (TF100-35D p. 19).';
      result.partial = true;
      if (dash === '0036') {
        notes.push('Catalog example 801A51-0036-C uses dash 0036, which is not in the Series 80 table.');
      }
    }

    return result;
  }

  function decodeEaton(partNumber) {
    if (partNumber == null || String(partNumber).trim() === '') {
      return fail('Please enter an Eaton Resilient Metallic Seals part number.');
    }

    var normalized = normalizeInput(partNumber);

    if (/^80/.test(normalized)) {
      return decodeBoss80(normalized);
    }
    if (/^(61|62|63)/.test(normalized)) {
      return decodeCSeal(normalized);
    }
    if (/^(66|67|68|69)/.test(normalized)) {
      return decodeESeal(normalized);
    }

    return fail(
      'Unrecognized Eaton series. Supported: C-Seals 61/62/63, E-Seals 66/67/68/69, Boss 80. Example: 614A91-0036-C'
    );
  }

  /**
   * Sonkit cross-reference (Johnny-confirmed PR #8 review):
   * 61→CI, 62→CA, 63→CE, 66/68→WI (W-Seal internal), 67/69→WE (W-Seal external),
   * 80→BI, material 9→Alloy718, W→Waspaloy. Material 5 stays undefined/flagged.
   * HT: C A/B→WH, R/S→SAAH; E-Seal→SAAH; Boss→WH.
   * Plating: chemical element + µm range (Ag13/38 style), Ø/0→00.
   */
  var SONKIT_PLATING_MAP = {
    'Ø': '00',
    '0': '00',
    '1': 'Ag13/38',
    X: 'Ag38/64',
    '2': 'Au8/20',
    Y: 'Au18/30',
    N: 'Ni13/51',
    '5': 'Ni38/76',
    '6': 'Pb25/64',
    P: 'Pb51/102',
    F: 'Ag38/64+Au8/20',
  };

  function resolveSonkitType(decoded) {
    if (!decoded) return null;
    if (decoded.series === '80') {
      return {
        type: BOSS_SONKIT_TYPE,
        label: 'Boss C-Seal',
        pressureRole: 'boss',
      };
    }
    if (decoded.family === 'E-Seal') {
      var eInfo = E_SEAL_TYPES[decoded.series];
      if (!eInfo || !eInfo.sonkitType) return null;
      return {
        type: eInfo.sonkitType,
        label: eInfo.sonkitLabel || 'W-Seal',
        pressureRole: /external/i.test(eInfo.pressure) ? 'external' : 'internal',
      };
    }
    var cInfo = C_SEAL_TYPES[decoded.series];
    if (!cInfo || !cInfo.sonkitType) return null;
    return {
      type: cInfo.sonkitType,
      label: cInfo.name,
      pressureRole: cInfo.sonkitPressure || 'internal',
    };
  }

  function customSonkitReason(decoded) {
    if (!decoded) return CUSTOM_SONKIT_NOTE;
    if (decoded.dashUnavailable || (decoded.partial && !decoded.sonkitEligible)) {
      return 'Dash / free-height combination is not tabulated — cannot build a Sonkit size.';
    }
    return CUSTOM_SONKIT_NOTE;
  }

  function sonkitMaterialFromDecoded(decoded, notes, unmapped) {
    if (decoded.materialCode === '9') {
      return 'Alloy718';
    }
    if (decoded.materialCode === 'W') {
      notes.push('Waspaloy mapped to Sonkit material Waspaloy (same name as Parker code 23).');
      return 'Waspaloy';
    }
    if (decoded.materialCode === '5' || decoded.materialDefined === false) {
      unmapped.push({
        segment: 'material',
        eatonCode: decoded.materialCode,
        reason: MATERIAL_5_NOTE,
      });
      return 'CONFIRM';
    }
    unmapped.push({
      segment: 'material',
      eatonCode: decoded.materialCode,
      reason: 'Material code has no verified Sonkit name — confirm with Sonkit.',
    });
    return 'CONFIRM';
  }

  function sonkitPlatingFromDecoded(decoded, notes, unmapped) {
    var code = decoded.platingCode;
    if (Object.prototype.hasOwnProperty.call(SONKIT_PLATING_MAP, code)) {
      var coat = SONKIT_PLATING_MAP[code];
      if (coat === '00') {
        notes.push('Unplated (Ø/0) mapped to Sonkit coating 00.');
      } else if (code === 'F') {
        notes.push(
          'Special Silver F (Eaton spec 0900) mapped to Sonkit Ag38/64+Au8/20 (Ag .0015–.0025" + Au .0003–.0008").'
        );
      } else {
        notes.push(
          'Eaton plating ' +
            code +
            ' (' +
            (decoded.plating || '') +
            ') mapped to Sonkit ' +
            coat +
            (decoded.platingSpec ? ' per ' + decoded.platingSpec : '') +
            '.'
        );
      }
      return coat;
    }
    unmapped.push({
      segment: 'plating',
      eatonCode: code,
      reason:
        'Eaton plating "' +
        (decoded.plating || code) +
        '" has no confirmed Sonkit coating code.',
    });
    return 'CONFIRM';
  }

  function sonkitHtFromDecoded(decoded, notes) {
    if (decoded.family === 'C-Seal' && decoded.thicknessHeatCode) {
      var letter = decoded.thicknessHeatCode;
      if (letter === 'A' || letter === 'B') {
        notes.push(
          'Eaton heat treat None (' + letter + ') → Sonkit WH (Johnny-confirmed).'
        );
        return 'WH';
      }
      if (letter === 'R' || letter === 'S') {
        notes.push(
          'Eaton heat treat Full (' + letter + ') → Sonkit SAAH (Johnny-confirmed).'
        );
        return 'SAAH';
      }
      notes.push('Unrecognized Eaton thickness/heat letter "' + letter + '".');
      return 'WH';
    }
    if (decoded.series === '80') {
      notes.push(
        'Boss Series 80 → Sonkit HT WH (Johnny-confirmed). Segment "' +
          (decoded.unlabeledSegment || '1A') +
          '" remains unlabeled in TF100-35D.'
      );
      return 'WH';
    }
    // E-Seal: no HT digit in PN; Johnny-confirmed default SAAH.
    notes.push('Eaton E-Seal → Sonkit HT SAAH (Johnny-confirmed; PN has no HT digit).');
    return 'SAAH';
  }

  function toSonkitPN(decoded) {
    if (!decoded) {
      return { ok: false, error: 'Decode failed', custom: false };
    }

    // Partial decodes without dash dimensions cannot build a Sonkit size.
    if (!decoded.ok) {
      if (decoded.partial && decoded.family) {
        return {
          ok: false,
          custom: true,
          message: CUSTOM_SONKIT_NOTE,
          eatonCanonical: decoded.canonical,
          reason: customSonkitReason(decoded),
          decodeError: decoded.error,
        };
      }
      return {
        ok: false,
        error: decoded.error || 'Decode failed',
        custom: false,
      };
    }

    if (!decoded.sonkitEligible) {
      return {
        ok: false,
        custom: true,
        message: CUSTOM_SONKIT_NOTE,
        eatonCanonical: decoded.canonical,
        reason: customSonkitReason(decoded),
      };
    }

    var typeInfo = resolveSonkitType(decoded);
    if (!typeInfo) {
      return {
        ok: false,
        custom: true,
        message: CUSTOM_SONKIT_NOTE,
        eatonCanonical: decoded.canonical,
      };
    }

    var sonkitType = typeInfo.type;
    var notes = [];
    var unmapped = [];

    if (typeInfo.label && /W-Seal/i.test(typeInfo.label)) {
      notes.push(
        'Eaton E-Seal → Sonkit ' +
          typeInfo.label +
          ' using type code ' +
          sonkitType +
          ' (Johnny-confirmed). Parker Wire Rings use OWI/OWE in Sonkit.'
      );
    }
    if (sonkitType === 'CA') {
      notes.push('Eaton Series 62 radial C-Seal → Sonkit CA (Johnny-confirmed).');
    }
    if (sonkitType === 'BI') {
      notes.push('Eaton Series 80 Boss C-Seal → Sonkit BI (Johnny-confirmed).');
    }

    // Diameter role: external CE/WE → ID; others (CI/CA/WI/BI) → OD.
    var useId = typeInfo.pressureRole === 'external' || sonkitType === 'CE' || sonkitType === 'WE';
    var diaType = useId ? 'ID' : 'OD';
    var diaIn = useId ? decoded.sealIdIn : decoded.sealOdIn;
    if (diaIn == null || !Number.isFinite(diaIn)) {
      return { ok: false, error: 'Missing dash diameter for Sonkit size', eatonCanonical: decoded.canonical };
    }
    var diaMm = format2Dec(toMM(diaIn));
    notes.push(
      'Size uses ' +
        diaType +
        ' from the TF100-35D dash / boss table; confirm diameter role with Sonkit.'
    );

    var freeHIn = decoded.freeHeightIn;
    var freeHMm = decoded.freeHeightMm != null ? decoded.freeHeightMm : freeHIn != null ? toMM(freeHIn) : null;
    var crossMm = freeHMm != null ? format2Dec(freeHMm) : null;
    var wallMm = decoded.thicknessMm != null ? format2Dec(decoded.thicknessMm) : null;
    if (crossMm == null) {
      return { ok: false, error: 'Missing free height for Sonkit size', eatonCanonical: decoded.canonical };
    }
    var sizeStr = diaType + diaMm + '*' + crossMm;
    if (wallMm) sizeStr += '*' + wallMm;
    sizeStr += 'mm';

    var sonkitMat = sonkitMaterialFromDecoded(decoded, notes, unmapped);
    var sonkitHT = sonkitHtFromDecoded(decoded, notes);
    var sonkitCoating = sonkitPlatingFromDecoded(decoded, notes, unmapped);

    var pn = sonkitType + '-' + sizeStr + '-' + sonkitMat + '-' + sonkitHT + '-' + sonkitCoating;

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
      eatonCanonical: decoded.canonical,
      sonkitLabel: typeInfo.label || null,
    };
  }

  function generateSonkitPN(partNumber) {
    var decoded = decodeEaton(partNumber);
    var converted = toSonkitPN(decoded);
    converted.decode = decoded;
    return converted;
  }

  return {
    decodeEaton: decodeEaton,
    toSonkitPN: toSonkitPN,
    generateSonkitPN: generateSonkitPN,
    CATALOG_REF: CATALOG_REF,
    SCOPE_NOTE: SCOPE_NOTE,
    CUSTOM_SONKIT_NOTE: CUSTOM_SONKIT_NOTE,
    MATERIAL_5_NOTE: MATERIAL_5_NOTE,
    C_SEAL_TYPES: C_SEAL_TYPES,
    E_SEAL_TYPES: E_SEAL_TYPES,
    BOSS_SONKIT_TYPE: BOSS_SONKIT_TYPE,
    SONKIT_PLATING_MAP: SONKIT_PLATING_MAP,
    C_FREE_HEIGHT: C_FREE_HEIGHT,
    C_THICKNESS_HEAT: C_THICKNESS_HEAT,
    C_PLATINGS: C_PLATINGS,
    E_MATERIALS: E_MATERIALS,
    C_MATERIALS: C_MATERIALS,
    SERIES80: SERIES80,
    formatIn: formatIn,
    formatMm: formatMm,
    toMM: toMM,
  };
});
