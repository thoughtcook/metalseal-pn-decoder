/**
 * JETSEAL Metallic Seals Intelligent Part Number decoder.
 * Data verified against official JETCAT catalogs:
 *   - C-Seals (JC Series — JETCAT No. 02)
 *   - E-Seals (JE / JH / JW Series — JETCAT No. 03)
 *   - V-Seals (JV Series — JETCAT No. 04)
 *   - Omega Seals (JM Series — JETCAT No. 05)
 *
 * Zero fabrication: every geometry / cross-section / material / HT / plating
 * code comes from the verified catalog tables. Sonkit PN conversion mappings
 * are intentionally omitted until Johnny confirms them — RFQ context only.
 *
 * Works in both browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JetsealDecoder = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CATALOG_REF =
    'JETSEAL Metallic Seals — JETCAT No. 02 (C-Seals), No. 03 (E-Seals), No. 04 (V-Seals), No. 05 (Omega Seals)';
  var SCOPE_NOTE =
    'Covers English-unit (J) Intelligent Part Numbering for C-Seals (CI/CE/CA), E-Seals (EI/EE/HI/HE/WI/WE), V-Seals (VI/VE), and Omega Seals (MI/ME). Metric / other JETSEAL families without published positional codes are out of scope.';
  var SONKIT_PENDING_NOTE =
    'JETSEAL→Sonkit part-number mapping is not yet confirmed — send the decoded specification for a Sonkit engineering quote / cross-check.';

  var INCH_TO_MM = 25.4;

  /** Geometry codes → family / pressure / diameter meaning / catalog. */
  var GEOMETRIES = {
    CI: {
      family: 'C-Seal',
      series: 'JC',
      catalog: 'JETCAT No. 02',
      name: 'C-Seal, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
    },
    CE: {
      family: 'C-Seal',
      series: 'JC',
      catalog: 'JETCAT No. 02',
      name: 'C-Seal, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
    },
    CA: {
      family: 'C-Seal',
      series: 'JC',
      catalog: 'JETCAT No. 02',
      name: 'C-Seal, Coaxial / Radial Interference',
      pressure: 'Coaxial / Radial Interference',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
    },
    EI: {
      family: 'E-Seal',
      series: 'JE',
      eSeries: 'JE',
      catalog: 'JETCAT No. 03',
      name: 'E-Seal, High Deflection, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
      allowedCs: ['01', '02'],
    },
    EE: {
      family: 'E-Seal',
      series: 'JE',
      eSeries: 'JE',
      catalog: 'JETCAT No. 03',
      name: 'E-Seal, High Deflection, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
      allowedCs: ['01', '02'],
    },
    HI: {
      family: 'E-Seal',
      series: 'JH',
      eSeries: 'JH',
      catalog: 'JETCAT No. 03',
      name: 'E-Seal, High Pressure, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
      allowedCs: ['03', '04', '05'],
    },
    HE: {
      family: 'E-Seal',
      series: 'JH',
      eSeries: 'JH',
      catalog: 'JETCAT No. 03',
      name: 'E-Seal, High Pressure, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
      allowedCs: ['03', '04', '05'],
    },
    WI: {
      family: 'E-Seal',
      series: 'JW',
      eSeries: 'JW',
      catalog: 'JETCAT No. 03',
      name: 'Two Convolution E-Seal, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
      allowedCs: ['06', '07'],
    },
    WE: {
      family: 'E-Seal',
      series: 'JW',
      eSeries: 'JW',
      catalog: 'JETCAT No. 03',
      name: 'Two Convolution E-Seal, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
      allowedCs: ['06', '07'],
    },
    VI: {
      family: 'V-Seal',
      series: 'JV',
      catalog: 'JETCAT No. 04',
      name: 'V-Seal, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
    },
    VE: {
      family: 'V-Seal',
      series: 'JV',
      catalog: 'JETCAT No. 04',
      name: 'V-Seal, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
    },
    MI: {
      family: 'Omega Seal',
      series: 'JM',
      catalog: 'JETCAT No. 05',
      name: 'Omega Seal, Internal Pressure',
      pressure: 'Internal',
      diameterMeaning: 'Maximum External OD',
      diameterKey: 'maxExternalOd',
    },
    ME: {
      family: 'Omega Seal',
      series: 'JM',
      catalog: 'JETCAT No. 05',
      name: 'Omega Seal, External Pressure',
      pressure: 'External',
      diameterMeaning: 'Minimum Internal ID',
      diameterKey: 'minInternalId',
    },
  };

  /** C-Seal cross-sections (JETCAT No. 02). */
  var C_CROSS_SECTIONS = {
    '01': {
      nom: '3/64"',
      freeHeight: '.046–.048"',
      thickness: '.005"',
      cavityDepth: '.036–.038"',
      maxCornerRadius: '.015"',
    },
    '02': {
      nom: '3/64"',
      freeHeight: '.046–.048"',
      thickness: '.007"',
      cavityDepth: '.036–.038"',
      maxCornerRadius: '.015"',
    },
    '03': {
      nom: '1/16"',
      freeHeight: '.062–.064"',
      thickness: '.007"',
      cavityDepth: '.049–.051"',
      maxCornerRadius: '.020"',
    },
    '04': {
      nom: '1/16"',
      freeHeight: '.062–.064"',
      thickness: '.010"',
      cavityDepth: '.049–.051"',
      maxCornerRadius: '.020"',
    },
    '05': {
      nom: '3/32"',
      freeHeight: '.093–.095"',
      thickness: '.008"',
      cavityDepth: '.073–.077"',
      maxCornerRadius: '.030"',
    },
    '06': {
      nom: '3/32"',
      freeHeight: '.093–.095"',
      thickness: '.012"',
      cavityDepth: '.073–.077"',
      maxCornerRadius: '.030"',
    },
    '07': {
      nom: '1/8"',
      freeHeight: '.124–.127"',
      thickness: '.010"',
      cavityDepth: '.098–.102"',
      maxCornerRadius: '.045"',
    },
    '08': {
      nom: '1/8"',
      freeHeight: '.124–.127"',
      thickness: '.015"',
      cavityDepth: '.098–.102"',
      maxCornerRadius: '.045"',
    },
    '09': {
      nom: '3/16"',
      freeHeight: '.186–.190"',
      thickness: '.015"',
      cavityDepth: '.149–.153"',
      maxCornerRadius: '.070"',
    },
    '10': {
      nom: '3/16"',
      freeHeight: '.186–.190"',
      thickness: '.020"',
      cavityDepth: '.149–.153"',
      maxCornerRadius: '.070"',
    },
    '11': {
      nom: '1/4"',
      freeHeight: '.248–.252"',
      thickness: '.020"',
      cavityDepth: '.198–.202"',
      maxCornerRadius: '.090"',
    },
    '12': {
      nom: '1/4"',
      freeHeight: '.248–.252"',
      thickness: '.025"',
      cavityDepth: '.198–.202"',
      maxCornerRadius: '.090"',
    },
  };

  /**
   * E-Seal cross-sections (JETCAT No. 03).
   * Code 04 thickness .015" verified from JETCAT 03 p.6 Pressure Capability table
   * (p.4 prints .115 as a misprint).
   */
  var E_CROSS_SECTIONS = {
    '01': {
      eSeries: 'JE',
      label: 'JE High Deflection',
      nom: '.108"',
      radialWidth: '.137" ref',
      freeHeight: '.103–.113"',
      thickness: '.010"',
      cavityDepth: '.086–.090"',
      maxCornerRadius: '.020"',
    },
    '02': {
      eSeries: 'JE',
      label: 'JE High Deflection',
      nom: '.140"',
      radialWidth: '.184" ref',
      freeHeight: '.135–.145"',
      thickness: '.012"',
      cavityDepth: '.116–.120"',
      maxCornerRadius: '.030"',
    },
    '03': {
      eSeries: 'JH',
      label: 'JH High Pressure',
      nom: '.102"',
      radialWidth: '.084" ref',
      freeHeight: '.100–.104"',
      thickness: '.010"',
      cavityDepth: '.086–.088"',
      maxCornerRadius: '.020"',
    },
    '04': {
      eSeries: 'JH',
      label: 'JH High Pressure',
      nom: '.132"',
      radialWidth: '.115" ref',
      freeHeight: '.129–.135"',
      thickness: '.015"',
      thicknessNote:
        'Thickness .015" verified from JETCAT 03 p.6 Pressure Capability table (p.4 prints .115 as a misprint)',
      cavityDepth: '.116–.118"',
      maxCornerRadius: '.030"',
    },
    '05': {
      eSeries: 'JH',
      label: 'JH High Pressure',
      nom: '.218"',
      radialWidth: '.177" ref',
      freeHeight: '.215–.221"',
      thickness: '.020"',
      cavityDepth: '.178–.183"',
      maxCornerRadius: '.030"',
    },
    '06': {
      eSeries: 'JW',
      label: 'JW 2-Convolution',
      nom: '.230"',
      radialWidth: '.137" ref',
      freeHeight: '.235–.245"',
      thickness: '.010"',
      cavityDepth: '.187–.193"',
      maxCornerRadius: '.020"',
    },
    '07': {
      eSeries: 'JW',
      label: 'JW 2-Convolution',
      nom: '.250"',
      radialWidth: '.184" ref',
      freeHeight: '.245–.255"',
      thickness: '.012"',
      cavityDepth: '.187–.193"',
      maxCornerRadius: '.030"',
    },
  };

  /** V-Seal cross-sections (JETCAT No. 04). */
  var V_CROSS_SECTIONS = {
    '01': {
      nom: '1/32"',
      freeHeight: '.033–.035"',
      thickness: '.008"',
      cavityDepth: '.028–.030"',
      maxCornerRadius: '.016"',
    },
    '02': {
      nom: '1/16"',
      freeHeight: '.060–.063"',
      thickness: '.012"',
      cavityDepth: '.050–.052"',
      maxCornerRadius: '.016"',
    },
    '03': {
      nom: '3/32"',
      freeHeight: '.089–.092"',
      thickness: '.018"',
      cavityDepth: '.076–.078"',
      maxCornerRadius: '.016"',
    },
    '04': {
      nom: '1/8"',
      freeHeight: '.122–.125"',
      thickness: '.022"',
      cavityDepth: '.106–.110"',
      maxCornerRadius: '.016"',
    },
  };

  /** Omega Seal cross-sections (JETCAT No. 05). */
  var OMEGA_CROSS_SECTIONS = {
    '01': {
      nom: '3/64"',
      freeHeight: '.046–.048"',
      thickness: '.012"',
      cavityDepth: '.043–.045"',
      maxCornerRadius: '.016"',
    },
    '02': {
      nom: '1/16"',
      freeHeight: '.064–.066"',
      thickness: '.017"',
      cavityDepth: '.050–.052"',
      maxCornerRadius: '.016"',
    },
    '03': {
      nom: '3/32"',
      freeHeight: '.090–.092"',
      thickness: '.025"',
      cavityDepth: '.076–.078"',
      maxCornerRadius: '.016"',
    },
    '04': {
      nom: '1/8"',
      freeHeight: '.124–.126"',
      thickness: '.031"',
      cavityDepth: '.106–.110"',
      maxCornerRadius: '.016"',
    },
  };

  var MATERIALS = {
    '01': {
      name: 'Alloy 718',
      specs: 'AMS 5596 / AMS 5589 / AMS 5662',
      tempLimitF: 1200,
      notes: 'Superior performance (NACE approved heat treat available)',
    },
    '02': {
      name: 'Alloy X-750',
      specs: 'AMS 5598 / AMS 5582 / AMS 5667',
      tempLimitF: 1100,
      notes: 'Excellent performance, lower load / spring back',
    },
    '03': {
      name: 'Waspaloy',
      specs: 'AMS 5544 / AMS 5706 / AMS 5586',
      tempLimitF: 1350,
      notes: 'Superior resistance to creep / stress relaxation above 1200°F',
    },
    '04': {
      name: 'Cres 304',
      specs: 'AMS 5511 / AMS 5560 / AMS 5639',
      tempLimitF: 800,
      notes: 'Effective within reduced temp. range, low spring back',
    },
    '05': {
      name: 'Elgiloy',
      specs: 'AMS 5876 / AMS 5833',
      tempLimitF: 900,
      notes: 'Excellent H2 embrittlement resistance',
    },
    '06': {
      name: 'Haynes 282',
      specs: 'AMS 5951',
      tempLimitF: 1600,
      notes: 'Superior for high temperature applications',
    },
    '07': {
      name: 'Hastelloy X',
      specs: 'AMS 5754 / AMS 5587 / AMS 5530',
      tempLimitF: 1500,
      notes: 'High temperature oxidation resistance',
    },
    '08': {
      name: 'Rene 41',
      specs: 'AMS 5545 / AMS 5712',
      tempLimitF: 1400,
      notes: 'High temperature and corrosion resistance',
    },
  };

  var HEAT_TREATS = {
    '00': {
      name: 'None',
      notes: 'Cres 304 — Strain-hardened condition and non-hardenable materials',
    },
    '01': {
      name: 'Solution and Precipitation',
      notes: 'Alloy 718, Alloy X-750, Rene 41 — General applications',
    },
    '02': {
      name: 'Solution Only',
      notes: 'Hastelloy X — Optimum corrosion resistance and mechanical properties',
    },
    '03': {
      name: 'Solution and Precipitation (NACE)',
      notes: 'Alloy 718 — Special heat treat for sour gas / H2S service',
    },
    '04': {
      name: 'Solution, Stabilization and Precipitation',
      notes: 'Waspaloy, Haynes 282 — Creep and relaxation resistance',
    },
    '05': {
      name: 'Solution and Precipitation (H2)',
      notes: 'Alloy 718 — High temperature H2 gas service',
    },
    '06': {
      name: 'Precipitation Only',
      notes: 'Alloy 718, Alloy X-750 — Static applications',
    },
  };

  var PLATINGS = {
    SSA: { name: 'Silver', thickness: '.0005–.0010"' },
    SSB: { name: 'Silver', thickness: '.0010–.0015"' },
    SSC: { name: 'Silver', thickness: '.0015–.0020"' },
    SSD: { name: 'Silver', thickness: '.002–.003"' },
    SSF: { name: 'Silver', thickness: '.003–.004"' },
    SAA: { name: 'Silver w/ Gold Underlay', thickness: '.0005–.0010"' },
    SAB: { name: 'Silver w/ Gold Underlay', thickness: '.0010–.0015"' },
    SAC: { name: 'Silver w/ Gold Underlay', thickness: '.0015–.0020"' },
    SAD: { name: 'Silver w/ Gold Underlay', thickness: '.002–.003"' },
    SAF: { name: 'Silver w/ Gold Underlay', thickness: '.003–.004"' },
    NIA: { name: 'Nickel', thickness: '.0005–.0010"' },
    NIB: { name: 'Nickel', thickness: '.0010–.0015"' },
    NIC: { name: 'Nickel', thickness: '.0015–.0020"' },
    NID: { name: 'Nickel', thickness: '.002–.003"' },
    NAA: { name: 'Nickel w/ Gold Underlay', thickness: '.0005–.0010"' },
    NAB: { name: 'Nickel w/ Gold Underlay', thickness: '.0010–.0015"' },
    NAC: { name: 'Nickel w/ Gold Underlay', thickness: '.0015–.0020"' },
    NAD: { name: 'Nickel w/ Gold Underlay', thickness: '.002–.003"' },
    AAA: { name: 'Gold', thickness: '.0005–.0010"' },
    AAB: { name: 'Gold', thickness: '.0010–.0015"' },
    AAC: { name: 'Gold', thickness: '.0015–.0020"' },
    AAD: { name: 'Gold', thickness: '.002–.003"' },
    CUA: { name: 'Copper', thickness: '.0005–.0010"' },
    CUB: { name: 'Copper', thickness: '.0010–.0015"' },
    CUC: { name: 'Copper', thickness: '.0015–.0020"' },
    CAA: { name: 'Copper w/ Gold Underlay', thickness: '.0005–.0010"' },
    CAB: { name: 'Copper w/ Gold Underlay', thickness: '.0010–.0015"' },
    CAC: { name: 'Copper w/ Gold Underlay', thickness: '.0015–.0020"' },
    TIN: { name: 'Tin', thickness: '.002–.004"' },
    TAC: { name: 'Tin w/ Gold Underlay', thickness: '.002–.004"' },
    PBC: { name: 'Lead', thickness: '.0015–.0025"' },
    PBD: { name: 'Lead', thickness: '.002–.004"' },
    TFB: { name: 'PTFE', thickness: '.001–.002"' },
    TFD: { name: 'PTFE', thickness: '.002–.003"' },
    PFB: { name: 'PFA', thickness: '.001–.002"' },
    PFD: { name: 'PFA', thickness: '.002–.003"' },
    TRB: { name: 'Tribaloy T-800', thickness: '.002–.004"' },
  };

  function fail(error) {
    return { ok: false, error: error };
  }

  function formatInches(n) {
    if (n == null || !isFinite(Number(n))) return null;
    return Number(n).toFixed(3);
  }

  function formatMm(inches) {
    if (inches == null || !isFinite(Number(inches))) return null;
    return (Number(inches) * INCH_TO_MM).toFixed(2);
  }

  function crossSectionTableFor(family) {
    if (family === 'C-Seal') return C_CROSS_SECTIONS;
    if (family === 'E-Seal') return E_CROSS_SECTIONS;
    if (family === 'V-Seal') return V_CROSS_SECTIONS;
    if (family === 'Omega Seal') return OMEGA_CROSS_SECTIONS;
    return null;
  }

  function buildCanonical(geom, diam, cs, mat, ht, plating) {
    var base = 'J' + geom + ' ' + diam + '-' + cs + mat + ht;
    if (plating) return base + '-' + plating;
    return base;
  }

  /**
   * Parse and decode a JETSEAL English-unit Intelligent Part Number.
   * Accepts optional space after geometry and optional spaces around hyphens.
   */
  function decodeJetseal(partNumber) {
    var raw = String(partNumber == null ? '' : partNumber).trim();
    if (!raw) {
      return fail('Empty part number. Expected J<GEOM> <DIAM>-<CS><MAT><HT>[-<PLATING>].');
    }

    var normalized = raw.toUpperCase().replace(/\s+/g, ' ').trim();
    var match = normalized.match(
      /^J\s*([A-Z]{2})\s*(\d{5})\s*-\s*(\d{2})(\d{2})(\d{2})(?:\s*-\s*([A-Z]{3}))?$/
    );
    if (!match) {
      return fail(
        'Invalid JETSEAL part number format. Expected J<GEOM> <DIAM>-<CS><MAT><HT>[-<PLATING>] (e.g. JCI 02707-030101-SSA).'
      );
    }

    var geomCode = match[1];
    var diamCode = match[2];
    var csCode = match[3];
    var matCode = match[4];
    var htCode = match[5];
    var platingCode = match[6] || null;

    var geom = GEOMETRIES[geomCode];
    if (!geom) {
      return fail(
        'Unknown seal geometry code "' +
          geomCode +
          '". Valid codes: ' +
          Object.keys(GEOMETRIES).join(', ') +
          '.'
      );
    }

    var csTable = crossSectionTableFor(geom.family);
    var cs = csTable && csTable[csCode];
    if (!cs) {
      return fail(
        'Cross-section code "' +
          csCode +
          '" is not listed for ' +
          geom.family +
          ' in ' +
          geom.catalog +
          '.'
      );
    }

    var material = MATERIALS[matCode];
    if (!material) {
      return fail(
        'Unknown material code "' +
          matCode +
          '". Valid codes: ' +
          Object.keys(MATERIALS).join(', ') +
          '.'
      );
    }

    var heatTreat = HEAT_TREATS[htCode];
    if (!heatTreat) {
      return fail(
        'Unknown heat treatment code "' +
          htCode +
          '". Valid codes: ' +
          Object.keys(HEAT_TREATS).join(', ') +
          '.'
      );
    }

    var plating = null;
    if (platingCode) {
      plating = PLATINGS[platingCode];
      if (!plating) {
        return fail(
          'Unknown plating / coating code "' +
            platingCode +
            '". Omit for unplated / bare metal, or use a catalog 3-letter code.'
        );
      }
    }

    var warnings = [];
    if (geom.family === 'E-Seal' && Array.isArray(geom.allowedCs)) {
      if (geom.allowedCs.indexOf(csCode) === -1) {
        warnings.push(
          'E-Seal series/cross-section mismatch: geometry ' +
            geomCode +
            ' (' +
            (geom.eSeries || geom.series) +
            ') typically uses cross-section codes ' +
            geom.allowedCs.join(', ') +
            ', but PN uses ' +
            csCode +
            ' (' +
            (cs.label || cs.eSeries || 'see catalog') +
            '). Confirm with JETSEAL.'
        );
      }
      if (cs.eSeries && geom.eSeries && cs.eSeries !== geom.eSeries) {
        warnings.push(
          'Cross-section ' +
            csCode +
            ' belongs to ' +
            cs.eSeries +
            ' while geometry ' +
            geomCode +
            ' is ' +
            geom.eSeries +
            '.'
        );
      }
    }

    var diamInches = parseInt(diamCode, 10) / 1000;
    var diamInDisplay = formatInches(diamInches);
    var diamMmDisplay = formatMm(diamInches);
    var canonical = buildCanonical(geomCode, diamCode, csCode, matCode, htCode, platingCode);

    var result = {
      ok: true,
      input: raw,
      canonical: canonical,
      signifier: 'J',
      signifierName: 'JETSEAL English units (inches)',
      geometryCode: geomCode,
      geometry: geom.name,
      family: geom.family,
      series: geom.series,
      eSeries: geom.eSeries || null,
      catalog: geom.catalog,
      pressure: geom.pressure,
      diameterCode: diamCode,
      diameterInches: diamInDisplay + '"',
      diameterInchesValue: diamInches,
      diameterMm: diamMmDisplay,
      diameterMeaning: geom.diameterMeaning,
      diameterKey: geom.diameterKey,
      crossSectionCode: csCode,
      crossSectionNom: cs.nom,
      crossSectionLabel: cs.label || null,
      freeHeight: cs.freeHeight,
      materialThickness: cs.thickness,
      materialThicknessNote: cs.thicknessNote || null,
      radialWidth: cs.radialWidth || null,
      cavityDepth: cs.cavityDepth,
      maxCornerRadius: cs.maxCornerRadius,
      materialCode: matCode,
      material: material.name,
      materialSpecs: material.specs,
      materialTempLimitF: material.tempLimitF,
      materialNotes: material.notes,
      heatTreatCode: htCode,
      heatTreat: heatTreat.name,
      heatTreatNotes: heatTreat.notes,
      platingCode: platingCode,
      plating: plating ? plating.name : 'Unplated / bare metal',
      platingThickness: plating ? plating.thickness : null,
      unplated: !platingCode,
      warnings: warnings,
      notes: cs.thicknessNote ? [cs.thicknessNote] : [],
      catalogRef: CATALOG_REF,
      scopeNote: SCOPE_NOTE,
    };

    return result;
  }

  /**
   * Build a plain-text RFQ / engineering-quote context from a decoded PN.
   * Used when Sonkit conversion mappings are not yet confirmed.
   */
  function buildRfqContext(decoded) {
    if (!decoded || !decoded.ok) return '';
    var lines = [
      'JETSEAL PN: ' + decoded.canonical,
      'Family: ' + decoded.family + ' (' + decoded.catalog + ')',
      'Geometry: ' + decoded.geometryCode + ' — ' + decoded.geometry,
      'Pressure: ' + decoded.pressure,
      decoded.diameterMeaning +
        ': ' +
        decoded.diameterInches +
        ' / ' +
        decoded.diameterMm +
        ' mm (code ' +
        decoded.diameterCode +
        ')',
      'Cross-section: ' +
        decoded.crossSectionCode +
        ' — nom ' +
        decoded.crossSectionNom +
        '; free height ' +
        decoded.freeHeight +
        '; thickness ' +
        decoded.materialThickness,
      'Material: ' +
        decoded.materialCode +
        ' — ' +
        decoded.material +
        ' (' +
        decoded.materialSpecs +
        '); ' +
        decoded.materialTempLimitF +
        '°F limit',
      'Heat treat: ' + decoded.heatTreatCode + ' — ' + decoded.heatTreat,
      'Plating: ' +
        (decoded.platingCode
          ? decoded.platingCode + ' — ' + decoded.plating + ' (' + decoded.platingThickness + ')'
          : 'Unplated / bare metal'),
    ];
    if (decoded.warnings && decoded.warnings.length) {
      lines.push('Warnings: ' + decoded.warnings.join(' | '));
    }
    lines.push(SONKIT_PENDING_NOTE);
    return lines.join('\n');
  }

  /**
   * Sonkit cross-reference — mappings not confirmed yet.
   * Returns custom/pending with RFQ context (no invented Sonkit PN).
   */
  function generateSonkitPN(partNumber) {
    var decoded = typeof partNumber === 'object' && partNumber && partNumber.ok
      ? partNumber
      : decodeJetseal(partNumber);
    if (!decoded.ok) {
      return { ok: false, error: decoded.error };
    }
    return {
      ok: false,
      custom: true,
      pending: true,
      message: SONKIT_PENDING_NOTE,
      rfqContext: buildRfqContext(decoded),
      jetsealCanonical: decoded.canonical,
      notes: [SONKIT_PENDING_NOTE],
    };
  }

  function toSonkitPN(partNumber) {
    return generateSonkitPN(partNumber);
  }

  return {
    decodeJetseal: decodeJetseal,
    generateSonkitPN: generateSonkitPN,
    toSonkitPN: toSonkitPN,
    buildRfqContext: buildRfqContext,
    formatIn: formatInches,
    formatMm: formatMm,
    GEOMETRIES: GEOMETRIES,
    C_CROSS_SECTIONS: C_CROSS_SECTIONS,
    E_CROSS_SECTIONS: E_CROSS_SECTIONS,
    V_CROSS_SECTIONS: V_CROSS_SECTIONS,
    OMEGA_CROSS_SECTIONS: OMEGA_CROSS_SECTIONS,
    MATERIALS: MATERIALS,
    HEAT_TREATS: HEAT_TREATS,
    PLATINGS: PLATINGS,
    CATALOG_REF: CATALOG_REF,
    SCOPE_NOTE: SCOPE_NOTE,
    SONKIT_PENDING_NOTE: SONKIT_PENDING_NOTE,
  };
});
