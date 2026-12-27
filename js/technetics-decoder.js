/**
 * Technetics Group Machined Static Metal Seals part-number decoder.
 * Data verified against: Machined Static Metal Seals Catalog
 * https://technetics.com/wp-content/uploads/2021/05/Machined-Metal-Seals.pdf
 *
 * Works in both browser (script tag) and Node (CommonJS require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TechneticsDecoder = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CATALOG_URL =
    'https://technetics.com/wp-content/uploads/2021/05/Machined-Metal-Seals.pdf';

  const SERIES = {
    '1100': {
      description:
        'External or bellows type, pressure balanced seal. Recommended for liquid systems. Not recommended above 1,500 psig.',
      pressure: 'external/balanced',
      family: '8100',
    },
    '8100': {
      description:
        'Internal pressure assisted seal recommended for liquid systems, up to 6,000 psi and 1,200°F.',
      pressure: 'internal',
      family: '8100',
    },
    '8101': {
      description: 'External pressure version of the 8100 series.',
      pressure: 'external',
      family: '8100',
    },
    '9100': {
      description:
        'Internal pressure assisted seal for liquid, gaseous or multiple phase systems.',
      pressure: 'internal',
      family: '8100',
    },
    '9101': {
      description: 'External pressure or internal vacuum (9101 series).',
      pressure: 'external',
      family: '8100',
    },
    '9200': {
      description:
        'Pressure assisted seal designed to be interchangeable with metal "O" rings (internal pressure).',
      pressure: 'internal',
      family: '9200',
    },
    '9201': {
      description: 'External pressure version of the 9200 series.',
      pressure: 'external',
      family: '9200',
    },
    '9300': {
      description:
        'Pressure assisted seal for internal pressure, up to 10,000 psi (rubber O-ring alternative).',
      pressure: 'internal',
      family: '9300',
    },
    '9301': {
      description: 'External pressure version of the 9300 series.',
      pressure: 'external',
      family: '9300',
    },
  };

  // Page 17 cross-section codes (9200/9201)
  const CROSS_SECTIONS = {
    '062': {
      ref: '1/16"',
      odRange: '.250 to 4.000',
      cavityOdTol: '± .002',
      cavityIdSubtract: '.143',
      cavityHeight: '.042 / .045',
      cornerRadius: '.015',
    },
    '093': {
      ref: '3/32"',
      odRange: '.500 to 8.000',
      cavityOdTol: '± .002',
      cavityIdSubtract: '.223',
      cavityHeight: '.065 / .069',
      cornerRadius: '.020',
    },
    '125': {
      ref: '1/8"',
      odRange: '.750 to 12.000',
      cavityOdTol: '± .0025',
      cavityIdSubtract: '.295',
      cavityHeight: '.090 / .095',
      cornerRadius: '.030',
    },
    '156': {
      ref: '5/32"',
      odRange: '1.000 to 16.000',
      cavityOdTol: '± .003',
      cavityIdSubtract: '.364',
      cavityHeight: '.115 / .120',
      cornerRadius: '.040',
    },
    '187': {
      ref: '3/16"',
      odRange: '1.500 to 20.000',
      cavityOdTol: '± .0035',
      cavityIdSubtract: '.440',
      cavityHeight: '.145 / .150',
      cornerRadius: '.050',
    },
    '250': {
      ref: '1/4"',
      odRange: '2.000 to 24.000',
      cavityOdTol: '± .004',
      cavityIdSubtract: '.580',
      cavityHeight: '.195 / .200',
      cornerRadius: '.060',
    },
  };

  // Page 18 dash table (8100/8101/9100/9101/1100). Values as printed.
  const DASH_8100 = {
    '2': { a: '.250', b: '.254', c: '.080', d: '.096' },
    '4': { a: '.343', b: '.347', c: '.173', d: '.096' },
    '5': { a: '.375', b: '.379', c: '.205', d: '.096' },
    '6': { a: '.437', b: '.441', c: '.267', d: '.096' },
    '7': { a: '.500', b: '.504', c: '.330', d: '.096' },
    '8': { a: '.562', b: '.566', c: '.392', d: '.096' },
    '9': { a: '.625', b: '.629', c: '.455', d: '.096' },
    '10': { a: '.687', b: '.691', c: '.517', d: '.096' },
    '11': { a: '.750', b: '.754', c: '.580', d: '.096' },
    '12': { a: '.812', b: '.816', c: '.642', d: '.096' },
    '13': { a: '.875', b: '.879', c: '.705', d: '.096' },
    '14': { a: '.937', b: '.941', c: '.767', d: '.096' },
    '15': { a: '1.000', b: '1.004', c: '.830', d: '.096' },
    '16': { a: '1.062', b: '1.066', c: '.892', d: '.096' },
    '17': { a: '1.125', b: '1.129', c: '.955', d: '.096' },
    '18': { a: '1.187', b: '1.191', c: '1.017', d: '.096' },
    '19': { a: '1.250', b: '1.254', c: '1.080', d: '.096' },
    '20': { a: '1.312', b: '1.316', c: '1.142', d: '.096' },
    '21': { a: '1.375', b: '1.379', c: '1.205', d: '.096' },
    '22': { a: '1.437', b: '1.441', c: '1.267', d: '.096' },
    '23': { a: '1.500', b: '1.504', c: '1.330', d: '.096' },
    '24': { a: '1.562', b: '1.566', c: '1.392', d: '.096' },
    '25': { a: '1.625', b: '1.629', c: '1.455', d: '.096' },
    '26': { a: '1.687', b: '1.691', c: '1.517', d: '.096' },
    '27': { a: '1.750', b: '1.754', c: '1.580', d: '.096' },
    '28': { a: '1.875', b: '1.875', c: '1.705', d: '.096' },
    '29': { a: '2.000', b: '2.004', c: '1.830', d: '.096' },
    '30': { a: '2.125', b: '2.129', c: '1.955', d: '.096' },
    '31': { a: '2.250', b: '2.254', c: '2.080', d: '.096' },
    '32': { a: '2.375', b: '2.379', c: '2.205', d: '.096' },
    '33': { a: '2.500', b: '2.504', c: '2.330', d: '.096' },
    '34': { a: '2.625', b: '2.629', c: '2.455', d: '.096' },
    '35': { a: '2.750', b: '2.754', c: '2.580', d: '.096' },
    '36': { a: '2.875', b: '2.879', c: '2.705', d: '.096' },
    '37': { a: '3.000', b: '3.004', c: '2.830', d: '.096' },
    '38': { a: '3.125', b: '3.129', c: '2.955', d: '.096' },
    '39': { a: '3.250', b: '3.254', c: '3.080', d: '.096' },
    '40': { a: '3.375', b: '3.279', c: '3.205', d: '.096' },
    '41': { a: '3.500', b: '3.504', c: '3.330', d: '.096' },
    '42': { a: '3.625', b: '3.630', c: '3.405', d: '.106' },
    '43': { a: '3.750', b: '3.755', c: '3.530', d: '.106' },
    '44': { a: '3.875', b: '3.880', c: '3.655', d: '.106' },
    '45': { a: '4.000', b: '4.005', c: '3.780', d: '.106' },
    '46': { a: '4.250', b: '4.255', c: '4.030', d: '.106' },
    '47': { a: '4.500', b: '4.505', c: '4.280', d: '.106' },
    '48': { a: '4.750', b: '4.755', c: '4.530', d: '.106' },
    '49': { a: '5.00', b: '5.005', c: '4.780', d: '.106' },
    '50': { a: '5.250', b: '5.255', c: '5.030', d: '.106' },
    '51': { a: '5.500', b: '5.505', c: '5.280', d: '.106' },
    '52': { a: '5.750', b: '5.755', c: '5.530', d: '.106' },
    '53': { a: '6.000', b: '6.005', c: '5.780', d: '.106' },
    '54': { a: '6.250', b: '6.255', c: '6.030', d: '.106' },
    '55': { a: '6.500', b: '6.505', c: '6.280', d: '.106' },
    '56': { a: '6.750', b: '6.755', c: '6.530', d: '.106' },
    '57': { a: '7.000', b: '7.005', c: '6.780', d: '.106' },
    '58': { a: '7.250', b: '7.255', c: '7.030', d: '.106' },
    '59': { a: '7.500', b: '7.505', c: '7.280', d: '.106' },
    '60': { a: '7.750', b: '7.755', c: '7.530', d: '.106' },
    '61': { a: '8.000', b: '8.005', c: '7.780', d: '.106' },
    '62': { a: '8.250', b: '8.255', c: '8.030', d: '.106' },
  };

  // Page 19 dash groups (9300/9301)
  const DASH_GROUPS_9300 = [
    {
      label: '006 thru 036',
      min: 6,
      max: 36,
      b: '.095',
      l: '.061/.062',
      r: '.010',
      s: '.070',
      tol: '± .002',
    },
    {
      label: '117 thru 159',
      min: 117,
      max: 159,
      b: '.140',
      l: '.081/.083',
      r: '.015',
      s: '.105',
      tol: '± .003',
    },
    {
      label: '217 thru 284',
      min: 217,
      max: 284,
      b: '.187',
      l: '.111/.113',
      r: '.020',
      s: '.150',
      tol: '± .004',
    },
  ];

  // Pages 20–21: 9300 'A' Cavity O.D. / 9301 'A' Cavity I.D. (as printed)
  const DASH_9300 = {
    '006': { od: '.254', id: '.114' },
    '007': { od: '.285', id: '.145' },
    '008': { od: '.316', id: '.176' },
    '009': { od: '.348', id: '.208' },
    '010': { od: '.379', id: '.239' },
    '011': { od: '.441', id: '.301' },
    '012': { od: '.504', id: '.364' },
    '013': { od: '.566', id: '.426' },
    '014': { od: '.629', id: '.489' },
    '015': { od: '.691', id: '.551' },
    '016': { od: '.754', id: '.614' },
    '017': { od: '.816', id: '.679' },
    '018': { od: '.879', id: '.739' },
    '019': { od: '.941', id: '.801' },
    '020': { od: '1.004', id: '.864' },
    '021': { od: '1.066', id: '.926' },
    '022': { od: '1.129', id: '.989' },
    '023': { od: '1.191', id: '1.051' },
    '024': { od: '1.254', id: '1.114' },
    '025': { od: '1.316', id: '1.176' },
    '026': { od: '1.379', id: '1.239' },
    '027': { od: '1.441', id: '1.301' },
    '028': { od: '1.504', id: '1.364' },
    '029': { od: '1.629', id: '1.489' },
    '030': { od: '1.754', id: '1.614' },
    '031': { od: '1.879', id: '1.739' },
    '032': { od: '2.004', id: '1.864' },
    '033': { od: '2.129', id: '1.989' },
    '034': { od: '2.254', id: '2.114' },
    '035': { od: '2.379', id: '2.239' },
    '036': { od: '2.504', id: '2.364' },
    '117': { od: '1.005', id: '.799' },
    '118': { od: '1.068', id: '.862' },
    '119': { od: '1.130', id: '.924' },
    '120': { od: '1.193', id: '.987' },
    '121': { od: '1.255', id: '1.049' },
    '122': { od: '1.318', id: '1.112' },
    '123': { od: '1.380', id: '1.174' },
    '124': { od: '1.443', id: '1.237' },
    '125': { od: '1.505', id: '1.299' },
    '126': { od: '1.568', id: '1.362' },
    '127': { od: '1.630', id: '1.424' },
    '128': { od: '1.693', id: '1.487' },
    '129': { od: '1.755', id: '1.549' },
    '130': { od: '1.818', id: '1.612' },
    '131': { od: '1.880', id: '1.674' },
    '132': { od: '1.943', id: '1.737' },
    '133': { od: '2.005', id: '1.799' },
    '134': { od: '2.068', id: '1.862' },
    '135': { od: '2.131', id: '1.925' },
    '136': { od: '2.193', id: '1.987' },
    '137': { od: '2.256', id: '2.050' },
    '138': { od: '2.318', id: '2.112' },
    '139': { od: '2.381', id: '2.175' },
    '140': { od: '2.443', id: '2.237' },
    '141': { od: '2.506', id: '2.300' },
    '142': { od: '2.568', id: '2.362' },
    '143': { od: '2.631', id: '2.425' },
    '144': { od: '2.693', id: '2.487' },
    '145': { od: '2.756', id: '2.550' },
    '146': { od: '2.818', id: '2.612' },
    '147': { od: '2.881', id: '2.674' },
    '148': { od: '2.943', id: '2.737' },
    '149': { od: '3.006', id: '2.800' },
    '150': { od: '3.068', id: '2.862' },
    '151': { od: '3.193', id: '2.987' },
    '152': { od: '3.443', id: '3.237' },
    '153': { od: '3.693', id: '3.487' },
    '154': { od: '3.943', id: '3.737' },
    '155': { od: '4.193', id: '3.987' },
    '156': { od: '4.443', id: '4.237' },
    '157': { od: '4.693', id: '4.487' },
    '158': { od: '4.943', id: '4.737' },
    '159': { od: '5.193', id: '4.987' },
    '217': { od: '1.449', id: '1.171' },
    '218': { od: '1.512', id: '1.234' },
    '219': { od: '1.574', id: '1.296' },
    '220': { od: '1.637', id: '1.359' },
    '221': { od: '1.700', id: '1.421' },
    '222': { od: '1.762', id: '1.484' },
    '223': { od: '1.887', id: '1.609' },
    '224': { od: '2.012', id: '1.734' },
    '225': { od: '2.137', id: '1.859' },
    '226': { od: '2.262', id: '1.984' },
    '227': { od: '2.387', id: '2.109' },
    '228': { od: '2.512', id: '2.234' },
    '229': { od: '2.637', id: '2.359' },
    '230': { od: '2.762', id: '2.484' },
    '231': { od: '2.887', id: '2.609' },
    '232': { od: '3.012', id: '2.734' },
    '233': { od: '3.137', id: '2.859' },
    '234': { od: '3.262', id: '2.984' },
    '235': { od: '3.387', id: '3.109' },
    '236': { od: '3.512', id: '3.234' },
    '237': { od: '3.637', id: '3.359' },
    '238': { od: '3.762', id: '3.484' },
    '239': { od: '3.887', id: '3.609' },
    '240': { od: '4.012', id: '3.734' },
    '241': { od: '4.137', id: '3.859' },
    '242': { od: '4.262', id: '3.984' },
    '243': { od: '4.387', id: '4.109' },
    '244': { od: '4.512', id: '4.234' },
    '245': { od: '4.637', id: '4.359' },
    '246': { od: '4.762', id: '4.484' },
    '247': { od: '4.887', id: '4.609' },
    '248': { od: '5.012', id: '4.734' },
    '249': { od: '5.137', id: '4.859' },
    '250': { od: '5.262', id: '4.984' },
    '251': { od: '5.387', id: '5.109' },
    '252': { od: '5.512', id: '5.234' },
    '253': { od: '5.637', id: '5.359' },
    '254': { od: '5.762', id: '5.484' },
    '255': { od: '5.887', id: '5.609' },
    '256': { od: '6.012', id: '5.734' },
    '257': { od: '6.137', id: '5.859' },
    '258': { od: '6.262', id: '5.984' },
    '259': { od: '6.512', id: '6.234' },
    '260': { od: '6.762', id: '6.484' },
    '261': { od: '7.012', id: '6.734' },
    '262': { od: '7.262', id: '6.984' },
    '263': { od: '7.512', id: '7.234' },
    '264': { od: '7.762', id: '7.484' },
    '265': { od: '8.012', id: '7.734' },
    '266': { od: '8.262', id: '7.984' },
    '267': { od: '8.512', id: '8.234' },
    '268': { od: '8.762', id: '8.484' },
    '269': { od: '9.012', id: '8.734' },
    '270': { od: '9.262', id: '8.984' },
    '271': { od: '9.512', id: '9.234' },
    '272': { od: '9.762', id: '9.484' },
    '273': { od: '10.012', id: '9.734' },
    '274': { od: '10.262', id: '9.984' },
    '275': { od: '10.762', id: '10.484' },
    '276': { od: '11.262', id: '10.984' },
    '277': { od: '11.762', id: '11.484' },
    '278': { od: '12.262', id: '11.984' },
    '279': { od: '13.262', id: '12.984' },
    '280': { od: '14.262', id: '13.984' },
    '281': { od: '15.262', id: '14.984' },
    '282': { od: '16.233', id: '15.955' },
    '283': { od: '17.233', id: '16.955' },
    '284': { od: '18.233', id: '17.955' },
  };

  // Materials: pages 12, 18, 19 (+ Custom 455 from examples)
  const MATERIALS = {
    '01': 'INCONEL X-750',
    '02': 'A-286',
    '03': 'INCONEL 718',
    '04': "RENE' 41",
    '05': 'SPECIAL ORDER',
    '06': 'WASPALOY',
    '07': '17-4PH',
    '08': 'Not Used',
    '09': 'INCOLOY 909',
    '10': '17-7 PH',
    '11': 'MARAGING STEEL',
    '12': 'Custom 455',
  };

  // Coatings: pages 13, 18, 19. Codes 09/10 are blank/unassigned in catalog.
  const COATINGS = {
    '00': { name: 'None', thickness: null, unassigned: false },
    '01': { name: 'Silver', thickness: '.0003"', unassigned: false },
    '02': { name: 'Silver', thickness: '.0010"', unassigned: false },
    '03': { name: 'Gold', thickness: '.0003"', unassigned: false },
    '04': { name: 'Gold', thickness: '.0010"', unassigned: false },
    '05': { name: 'SPECIAL ORDER', thickness: null, unassigned: false },
    '06': { name: 'Recrystalized Nickel', thickness: '.0003"', unassigned: false },
    '07': { name: 'Recrystalized Nickel', thickness: '.0010"', unassigned: false },
    '08': { name: 'PTFE', thickness: '.0020"', unassigned: false },
    '09': { name: '', thickness: null, unassigned: true },
    '10': { name: '', thickness: null, unassigned: true },
  };

  function fail(error) {
    return { ok: false, error: String(error), catalogUrl: CATALOG_URL };
  }

  function stripPressureTest(raw) {
    let s = String(raw == null ? '' : raw).trim();
    let pressureTest = false;
    // Optional (T) with optional leading hyphen/space
    const m = s.match(/^(.*?)(?:\s*-?\s*)\(\s*T\s*\)\s*$/i);
    if (m) {
      pressureTest = true;
      s = m[1].trim();
    }
    return { body: s, pressureTest };
  }

  function resolveMaterial(code) {
    if (!Object.prototype.hasOwnProperty.call(MATERIALS, code)) {
      return null;
    }
    return { code, name: MATERIALS[code] };
  }

  function resolveCoating(code) {
    if (!Object.prototype.hasOwnProperty.call(COATINGS, code)) {
      return null;
    }
    const c = COATINGS[code];
    return {
      code,
      name: c.name,
      thickness: c.thickness,
      unassigned: c.unassigned,
    };
  }

  function formatOdFromThousandths(digits) {
    if (!/^\d+$/.test(digits) || digits.length < 1) return null;
    const n = Number(digits);
    if (!Number.isFinite(n)) return null;
    const inches = n / 1000;
    // Keep three decimal places to match catalog example 10250 → 10.250
    return inches.toFixed(3);
  }

  function findDashGroup9300(dashNum) {
    for (let i = 0; i < DASH_GROUPS_9300.length; i++) {
      const g = DASH_GROUPS_9300[i];
      if (dashNum >= g.min && dashNum <= g.max) return g;
    }
    return null;
  }

  function decode9200(series, body, pressureTest) {
    // Forms:
    // 9200-187-10250-12 08
    // 9200-187-10250-12-08
    // 9200-187-10250-1208
    const re =
      /^(9200|9201)-(\d{3})-(\d+)-(\d{2})(?:[\s-]+(\d{2})|(\d{2}))$/i;
    const m = body.match(re);
    if (!m) {
      return fail(
        'Invalid 9200/9201 part number. Expected: SERIES-CROSSSECTION-OD-MATERIAL COATING, e.g. 9200-187-10250-12 08-(T)'
      );
    }
    const crossCode = m[2];
    const odDigits = m[3];
    const matCode = m[4];
    const coatCode = m[5] || m[6];
    const cs = CROSS_SECTIONS[crossCode];
    if (!cs) {
      return fail(
        `Unknown cross-section code "${crossCode}". Catalog codes: 062, 093, 125, 156, 187, 250.`
      );
    }
    const od = formatOdFromThousandths(odDigits);
    if (!od) {
      return fail('Invalid nominal seal O.D. (expected thousandths of an inch).');
    }
    const material = resolveMaterial(matCode);
    if (!material) {
      return fail(`Unknown material code "${matCode}".`);
    }
    const coating = resolveCoating(coatCode);
    if (!coating) {
      return fail(`Unknown coating code "${coatCode}".`);
    }

    const odNum = Number(od);
    const cavityId =
      Number.isFinite(odNum) && Number.isFinite(Number(cs.cavityIdSubtract))
        ? (odNum - Number(cs.cavityIdSubtract)).toFixed(3)
        : null;

    return {
      ok: true,
      family: '9200',
      series,
      seriesDescription: SERIES[series].description,
      pressureDirection: SERIES[series].pressure,
      crossSectionCode: crossCode,
      crossSection: cs.ref,
      odRange: cs.odRange,
      nominalOdIn: od,
      cavityOd: `Nominal Seal O.D. ${cs.cavityOdTol}`,
      cavityId: cavityId
        ? `${cavityId} (Nominal Seal O.D. minus ${cs.cavityIdSubtract}")`
        : `Nominal Seal O.D. minus ${cs.cavityIdSubtract}"`,
      cavityHeight: cs.cavityHeight,
      cornerRadius: cs.cornerRadius,
      materialCode: material.code,
      material: material.name,
      coatingCode: coating.code,
      coating: coating.unassigned
        ? 'Unassigned in catalog (blank)'
        : coating.name,
      coatingThickness: coating.thickness,
      coatingUnassigned: coating.unassigned,
      pressureTest,
      catalogUrl: CATALOG_URL,
    };
  }

  function decode8100(series, body, pressureTest) {
    // Forms:
    // 8100-18-01-03
    // 8100-18-0103
    // 8100-24-1201
    const re = /^(8100|8101|9100|9101|1100)-(\d+)-(\d{2})(?:-(\d{2})|(\d{2}))$/i;
    const m = body.match(re);
    if (!m) {
      return fail(
        'Invalid 8100-family part number. Expected: SERIES-DASH-MATERIAL-COATING, e.g. 8100-18-01-03 (T)'
      );
    }
    const dash = m[2];
    const matCode = m[3];
    const coatCode = m[4] || m[5];
    if (!/^\d+$/.test(dash)) {
      return fail(`Invalid dash size "${dash}".`);
    }
    // Table keys are without leading zeros (e.g. "18"); reject unknown sizes such as -3.
    const dashKey = String(Number(dash));
    const dims = DASH_8100[dashKey];
    if (!dims) {
      return fail(
        `Unknown dash size "${dash}". Catalog lists -2, -4 through -62 (no -3).`
      );
    }
    const material = resolveMaterial(matCode);
    if (!material) {
      return fail(`Unknown material code "${matCode}".`);
    }
    const coating = resolveCoating(coatCode);
    if (!coating) {
      return fail(`Unknown coating code "${coatCode}".`);
    }

    return {
      ok: true,
      family: '8100',
      series,
      seriesDescription: SERIES[series].description,
      pressureDirection: SERIES[series].pressure,
      dashSize: String(Number(dash)),
      sealOd: dims.a,
      cavityOd: dims.b,
      cavityId: dims.c,
      cavityHeight: dims.d,
      materialCode: material.code,
      material: material.name,
      coatingCode: coating.code,
      coating: coating.unassigned
        ? 'Unassigned in catalog (blank)'
        : coating.name,
      coatingThickness: coating.thickness,
      coatingUnassigned: coating.unassigned,
      pressureTest,
      catalogUrl: CATALOG_URL,
    };
  }

  function decode9300(series, body, pressureTest) {
    // Forms:
    // 9300-036-0307
    // 9300-036-03-07
    const re = /^(9300|9301)-(\d{3})-(\d{2})(?:-(\d{2})|(\d{2}))$/i;
    const m = body.match(re);
    if (!m) {
      return fail(
        'Invalid 9300/9301 part number. Expected: SERIES-DASH-MATERIALCOATING, e.g. 9300-036-0307'
      );
    }
    const dash = m[2];
    const matCode = m[3];
    const coatCode = m[4] || m[5];
    const dims = DASH_9300[dash];
    if (!dims) {
      return fail(
        `Unknown 9300/9301 dash size "${dash}". Catalog lists 006–036, 117–159, and 217–284.`
      );
    }
    const dashNum = Number(dash);
    const group = findDashGroup9300(dashNum);
    if (!group) {
      return fail(`Dash size "${dash}" is not in a catalog dash group.`);
    }
    const material = resolveMaterial(matCode);
    if (!material) {
      return fail(`Unknown material code "${matCode}".`);
    }
    const coating = resolveCoating(coatCode);
    if (!coating) {
      return fail(`Unknown coating code "${coatCode}".`);
    }

    const result = {
      ok: true,
      family: '9300',
      series,
      seriesDescription: SERIES[series].description,
      pressureDirection: SERIES[series].pressure,
      dashSize: dash,
      dashGroup: group.label,
      minCavityRadialWidth: group.b,
      cavityDepth: group.l,
      maxCornerRadius: group.r,
      sealRadialWidth: group.s,
      cavityTol: group.tol,
      materialCode: material.code,
      material: material.name,
      coatingCode: coating.code,
      coating: coating.unassigned
        ? 'Unassigned in catalog (blank)'
        : coating.name,
      coatingThickness: coating.thickness,
      coatingUnassigned: coating.unassigned,
      pressureTest,
      catalogUrl: CATALOG_URL,
    };

    if (series === '9300') {
      result.cavityOd = dims.od;
      result.cavityId = null;
    } else {
      result.cavityOd = null;
      result.cavityId = dims.id;
    }

    return result;
  }

  function decodeTechnetics(partNumber) {
    if (partNumber == null) {
      return fail('Please enter a Technetics machined static metal seal part number.');
    }
    const raw = String(partNumber).trim();
    if (!raw) {
      return fail('Please enter a Technetics machined static metal seal part number.');
    }

    const { body, pressureTest } = stripPressureTest(raw);
    if (!body) {
      return fail('Incomplete part number after removing optional (T) suffix.');
    }

    // Reject leftover trailing junk after a would-be valid PN
    const seriesMatch = body.match(/^(1100|8100|8101|9100|9101|9200|9201|9300|9301)\b/i);
    if (!seriesMatch) {
      return fail(
        'Unrecognized series. Supported machined static metal seal series: 1100, 8100/8101, 9100/9101, 9200/9201, 9300/9301. HELICOFLEX® and C-Flex are not covered (no published positional code table).'
      );
    }
    const series = seriesMatch[1];
    const info = SERIES[series];
    if (!info) {
      return fail(`Unsupported series "${series}".`);
    }

    if (info.family === '9200') {
      return decode9200(series, body, pressureTest);
    }
    if (info.family === '8100') {
      return decode8100(series, body, pressureTest);
    }
    if (info.family === '9300') {
      return decode9300(series, body, pressureTest);
    }
    return fail(`Unsupported series family for "${series}".`);
  }

  return {
    decodeTechnetics,
    CATALOG_URL,
    SERIES,
    CROSS_SECTIONS,
    MATERIALS,
    COATINGS,
  };
});
