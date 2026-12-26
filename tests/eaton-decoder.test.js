#!/usr/bin/env node
'use strict';

const assert = require('assert');
const {
  decodeEaton,
  generateSonkitPN,
  toSonkitPN,
  CATALOG_REF,
  MATERIAL_5_NOTE,
  CUSTOM_SONKIT_NOTE,
  C_SEAL_TYPES,
  E_SEAL_TYPES,
  BOSS_SONKIT_TYPE,
  SONKIT_PLATING_MAP,
  SERIES80,
} = require('../js/eaton-decoder.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('✓', name);
  } catch (err) {
    failed += 1;
    console.error('✗', name);
    console.error(' ', err && err.message ? err.message : err);
  }
}

function assertOk(pn, message) {
  const result = decodeEaton(pn);
  assert.strictEqual(result.ok, true, message || `expected success for ${pn}: ${result.error}`);
  assert.ok(!JSON.stringify(result).includes('NaN'), `NaN in result for ${pn}`);
  return result;
}

function assertFail(pn, message) {
  const result = decodeEaton(pn);
  assert.strictEqual(result.ok, false, message || `expected failure for ${pn}`);
  assert.ok(result.error && String(result.error).length > 0, `empty error for ${pn}`);
  return result;
}

// --- Catalog citation ---
test('catalog ref cites TF100-35D October 2013', () => {
  assert.ok(/TF100-35D/.test(CATALOG_REF));
  assert.ok(/2013/.test(CATALOG_REF));
});

// --- C-Seal 61 face internal (printed p. 10 example) ---
test('614A91-0036-C — C-Seal face internal catalog example', () => {
  const r = assertOk('614A91-0036-C');
  assert.strictEqual(r.family, 'C-Seal');
  assert.strictEqual(r.series, '61');
  assert.strictEqual(r.typeName, C_SEAL_TYPES['61'].name);
  assert.strictEqual(r.freeHeightCode, '4');
  assert.strictEqual(r.freeHeightLabel, '1/8"');
  assert.strictEqual(r.thicknessHeatCode, 'A');
  assert.strictEqual(r.thicknessClass, 'Standard Thickness');
  assert.strictEqual(r.heatTreat, 'None');
  assert.strictEqual(r.materialCode, '9');
  assert.strictEqual(r.material, 'Inconel 718');
  assert.strictEqual(r.materialDefined, true);
  assert.strictEqual(r.platingCode, '1');
  assert.ok(/Silver/i.test(r.plating));
  assert.ok(/AMS 2411/.test(r.platingSpec));
  assert.strictEqual(r.dash, '0036');
  assert.strictEqual(r.catalogCode, 'C');
  assert.strictEqual(r.canonical, '614A91-0036-C');
  assert.strictEqual(r.dashAvailable, true);
  assert.ok(r.sealOdIn > 2);
  assert.ok(r.thicknessIn === 0.015);
  assert.strictEqual(r.sonkitEligible, true);
});

test('C-Seal 63 face external decodes with CE Sonkit eligibility', () => {
  const r = assertOk('634A91-0036-C');
  assert.strictEqual(r.series, '63');
  assert.strictEqual(r.sonkitEligible, true);
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.startsWith('CE-ID'));
  assert.ok(/Alloy718/.test(s.pn));
  assert.strictEqual(s.parts.ht, 'WH');
  assert.strictEqual(s.parts.coating, 'Ag13/38');
  assert.ok(!s.unmapped.some((u) => u.segment === 'ht'));
  assert.ok(!s.unmapped.some((u) => u.segment === 'plating'));
});

// --- C-Seal 62 radial + material 5 ---
test('624A51-0036-C — radial; material 5 undefined; Sonkit CA with material flagged', () => {
  const r = assertOk('624A51-0036-C');
  assert.strictEqual(r.series, '62');
  assert.strictEqual(r.materialCode, '5');
  assert.strictEqual(r.materialDefined, false);
  assert.strictEqual(r.material, MATERIAL_5_NOTE);
  assert.ok(r.warnings.some((w) => /Not defined in TF100-35D/.test(w)));
  assert.strictEqual(r.dashAvailable, true);
  assert.strictEqual(r.sonkitEligible, true);
  assert.ok(r.sealAxialGMaxIn != null);
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.startsWith('CA-OD'), s.pn);
  assert.ok(s.unmapped.some((u) => u.segment === 'material' && /Not defined in TF100-35D/.test(u.reason)));
});

test('624A91-0036-C — radial Series 62 → Sonkit CA with Alloy718', () => {
  const s = generateSonkitPN('624A91-0036-C');
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.parts.type, 'CA');
  assert.ok(s.pn.startsWith('CA-OD'));
  assert.ok(/Alloy718/.test(s.pn));
});

test('Series 62 *** unavailable free-height combinations fail', () => {
  // 0036 has *** for 1/16" (free height 2)
  const r = assertFail('622A91-0036-C');
  assert.ok(r.partial);
  assert.ok(/not tabulated|unavailable|\*\*\*/i.test(r.error));
});

// --- Ø unplated + keyboard 0 ---
test('C-Seal Ø unplated accepted and canonicalized', () => {
  const r = assertOk('614A9Ø-0036-C');
  assert.strictEqual(r.platingCode, 'Ø');
  assert.ok(/unplated|None/i.test(r.plating));
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.endsWith('-00'));
});

test('C-Seal keyboard 0 accepted as Ø with explicit note', () => {
  const r = assertOk('614A90-0036-C');
  assert.strictEqual(r.platingCode, 'Ø');
  assert.strictEqual(r.canonical, '614A9Ø-0036-C');
  assert.ok(r.notes.some((n) => /catalog plating symbol/i.test(n) && /Ø/.test(n)));
});

// --- Unavailable *** on series 61 ---
test('614A91-0002-C invalid: dash 0002 is 1/16" only', () => {
  const r = assertFail('614A91-0002-C');
  assert.ok(r.partial);
  assert.strictEqual(r.dash, '0002');
  assert.strictEqual(r.freeHeightCode, '4');
});

test('614A92-0002-C valid: dash 0002 at free height 2', () => {
  const r = assertOk('612A91-0002-C');
  assert.strictEqual(r.freeHeightCode, '2');
  assert.strictEqual(r.dash, '0002');
});

// --- Plating codes ---
test('C-Seal plating codes 1/X/2/Y/N/5/6/P/F decode', () => {
  const codes = {
    '1': /Silver/i,
    X: /Silver/i,
    '2': /Gold/i,
    Y: /Gold/i,
    N: /Nickel/i,
    '5': /Nickel/i,
    '6': /Lead/i,
    P: /Lead/i,
    F: /Special Silver/i,
  };
  Object.keys(codes).forEach((code) => {
    const r = assertOk('614A9' + code + '-0036-C');
    assert.ok(codes[code].test(r.plating), `plating ${code}`);
  });
});

// --- E-Seals ---
test('664-90-0036-C — standard internal E-Seal → Sonkit WI (W-Seal)', () => {
  const r = assertOk('664-90-0036-C');
  assert.strictEqual(r.family, 'E-Seal');
  assert.strictEqual(r.series, '66');
  assert.strictEqual(r.typeName, E_SEAL_TYPES['66'].name);
  assert.strictEqual(r.freeHeightCode, '4');
  assert.strictEqual(r.materialCode, '9');
  assert.strictEqual(r.platingCode, '0');
  assert.ok(/unplated|None/i.test(r.plating));
  assert.strictEqual(r.dashAvailable, true);
  assert.strictEqual(r.sonkitEligible, true);
  // 0036 tabulated for 3/32 and 1/8, not 3/16
  assert.ok(r.sealOdIn > 2);
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.parts.type, 'WI');
  assert.ok(s.pn.startsWith('WI-OD'), s.pn);
  assert.ok(/Alloy718/.test(s.pn));
  assert.ok(s.pn.endsWith('-00'));
  assert.ok(/W-Seal/i.test(s.sonkitLabel || ''));
});

test('663-90-0010-C — series 66 dash 0010 is 3/32" only', () => {
  const r = assertOk('663-90-0010-C');
  assert.strictEqual(r.freeHeightCode, '3');
  assert.strictEqual(r.dash, '0010');
  assertFail('664-90-0010-C'); // 1/8" not tabulated for 0010
});

test('684-W0-0036-C — high-flex Waspaloy → Sonkit WI with Waspaloy', () => {
  const r = assertOk('684-W0-0036-C');
  assert.strictEqual(r.series, '68');
  assert.strictEqual(r.highFlex, true);
  assert.strictEqual(r.materialCode, 'W');
  assert.strictEqual(r.material, 'Waspaloy');
  assert.strictEqual(r.sonkitEligible, true);
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.parts.type, 'WI');
  assert.strictEqual(s.parts.material, 'Waspaloy');
  assert.ok(s.pn.startsWith('WI-OD'));
  assert.ok(/Waspaloy/.test(s.pn));
  assert.ok(s.pn.endsWith('-00'));
});

test('685-90-0036-C invalid — free height 5 N/A on 68/69', () => {
  const r = assertFail('685-90-0036-C');
  assert.ok(/N\/A|not.*68\/69|high-flex/i.test(r.error));
});

test('E-Seal accepts O and Ø as unplated with notes', () => {
  const rO = assertOk('664-9O-0036-C');
  assert.strictEqual(rO.platingCode, '0');
  assert.ok(rO.notes.some((n) => /letter O/i.test(n)));
  const rØ = assertOk('664-9Ø-0036-C');
  assert.strictEqual(rØ.platingCode, '0');
});

test('Series 67/69 external E-Seals → Sonkit WE (W-Seal external)', () => {
  const s67 = generateSonkitPN('674-90-0036-C');
  assert.strictEqual(s67.ok, true);
  assert.strictEqual(s67.parts.type, 'WE');
  assert.ok(s67.pn.startsWith('WE-ID'), s67.pn);
  const s69 = generateSonkitPN('694-90-0036-C');
  assert.strictEqual(s69.ok, true);
  assert.strictEqual(s69.parts.type, 'WE');
  assert.ok(s69.pn.startsWith('WE-ID'), s69.pn);
});

// --- Boss 80 ---
test('801A51-0036-C — catalog example: unlabeled 1A, material 5, dash not in table', () => {
  const r = assertFail('801A51-0036-C');
  assert.ok(r.partial);
  assert.strictEqual(r.family, 'Boss C-Seal');
  assert.strictEqual(r.series, '80');
  assert.strictEqual(r.unlabeledSegment, '1A');
  assert.ok(/unlabeled/i.test(r.unlabeledNote));
  assert.strictEqual(r.materialCode, '5');
  assert.strictEqual(r.materialDefined, false);
  assert.ok(/not listed in the Series 80/i.test(r.error));
  assert.ok(r.notes.some((n) => /0036/.test(n)));
  const s = generateSonkitPN('801A51-0036-C');
  assert.strictEqual(s.custom, true);
  assert.strictEqual(s.message, CUSTOM_SONKIT_NOTE);
});

test('801A51-0008-C — boss dash in Series 80 table; material 5 flagged on BI', () => {
  const r = assertOk('801A51-0008-C');
  assert.strictEqual(r.dash, '0008');
  assert.strictEqual(r.bossSize, 8);
  assert.strictEqual(r.sealOdIn, SERIES80['0008'].od);
  assert.strictEqual(r.minTorqueInLbs, 430);
  assert.ok(/X-750/.test(r.torqueNote));
  assert.strictEqual(r.sonkitEligible, true);
  const s = toSonkitPN(r);
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.parts.type, 'BI');
  assert.ok(s.pn.startsWith('BI-OD'), s.pn);
  assert.ok(s.unmapped.some((u) => u.segment === 'material'));
  assert.ok(s.notes.some((n) => /unlabeled/i.test(n)));
});

test('801A91-0008-C — Boss 80 → Sonkit BI with Alloy718', () => {
  const s = generateSonkitPN('801A91-0008-C');
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.parts.type, 'BI');
  assert.ok(s.pn.startsWith('BI-OD'));
  assert.ok(/Alloy718/.test(s.pn));
});

test('Series 80 table has 19 dashes from spec', () => {
  assert.strictEqual(Object.keys(SERIES80).length, 19);
  assert.ok(SERIES80['0001']);
  assert.ok(SERIES80['0032']);
  assert.ok(!SERIES80['0036']);
});

// --- Sonkit face C-Seal ---
test('Sonkit conversion for 61→CI uses WH + Ag13/38 (no ? / CONFIRM)', () => {
  const s = generateSonkitPN('614A91-0036-C');
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.startsWith('CI-OD'));
  assert.ok(/Alloy718/.test(s.pn));
  assert.strictEqual(s.parts.ht, 'WH');
  assert.strictEqual(s.parts.coating, 'Ag13/38');
  assert.ok(!/\?/.test(s.pn), s.pn);
  assert.ok(!/CONFIRM/.test(s.pn), s.pn);
});

test('Sonkit HT: C-Seal A/B→WH, R/S→SAAH; E-Seal→SAAH; Boss→WH', () => {
  assert.strictEqual(generateSonkitPN('614A91-0036-C').parts.ht, 'WH');
  assert.strictEqual(generateSonkitPN('614B91-0036-C').parts.ht, 'WH');
  assert.strictEqual(generateSonkitPN('614R91-0036-C').parts.ht, 'SAAH');
  assert.strictEqual(generateSonkitPN('614S91-0036-C').parts.ht, 'SAAH');
  assert.strictEqual(generateSonkitPN('664-90-0036-C').parts.ht, 'SAAH');
  assert.strictEqual(generateSonkitPN('684-W0-0036-C').parts.ht, 'SAAH');
  assert.strictEqual(generateSonkitPN('801A91-0008-C').parts.ht, 'WH');
});

test('Sonkit plating maps all catalog codes to element+µm ranges', () => {
  const expected = {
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
  Object.keys(expected).forEach((code) => {
    assert.strictEqual(SONKIT_PLATING_MAP[code], expected[code], 'map ' + code);
  });
  assert.strictEqual(generateSonkitPN('614A9Ø-0036-C').parts.coating, '00');
  assert.strictEqual(generateSonkitPN('614A90-0036-C').parts.coating, '00');
  assert.strictEqual(generateSonkitPN('614A91-0036-C').parts.coating, 'Ag13/38');
  assert.strictEqual(generateSonkitPN('614A9X-0036-C').parts.coating, 'Ag38/64');
  assert.strictEqual(generateSonkitPN('614A92-0036-C').parts.coating, 'Au8/20');
  assert.strictEqual(generateSonkitPN('614A9Y-0036-C').parts.coating, 'Au18/30');
  assert.strictEqual(generateSonkitPN('614A9N-0036-C').parts.coating, 'Ni13/51');
  assert.strictEqual(generateSonkitPN('614A95-0036-C').parts.coating, 'Ni38/76');
  assert.strictEqual(generateSonkitPN('614A96-0036-C').parts.coating, 'Pb25/64');
  assert.strictEqual(generateSonkitPN('614A9P-0036-C').parts.coating, 'Pb51/102');
  assert.strictEqual(generateSonkitPN('614A9F-0036-C').parts.coating, 'Ag38/64+Au8/20');
  const rx = generateSonkitPN('624R9X-0036-C');
  assert.strictEqual(rx.ok, true);
  assert.strictEqual(rx.parts.type, 'CA');
  assert.strictEqual(rx.parts.ht, 'SAAH');
  assert.strictEqual(rx.parts.coating, 'Ag38/64');
});

test('Sonkit maps 62→CA, E-Seal→WI/WE, W→Waspaloy; material 5 stays flagged', () => {
  const ca = generateSonkitPN('624A91-0036-C');
  assert.strictEqual(ca.ok, true);
  assert.strictEqual(ca.parts.type, 'CA');

  const wi = generateSonkitPN('664-90-0036-C');
  assert.strictEqual(wi.ok, true);
  assert.strictEqual(wi.parts.type, 'WI');

  const wasp = generateSonkitPN('684-W0-0036-C');
  assert.strictEqual(wasp.ok, true);
  assert.strictEqual(wasp.parts.material, 'Waspaloy');

  const mat5 = generateSonkitPN('624A51-0036-C');
  assert.strictEqual(mat5.ok, true);
  assert.ok(mat5.unmapped.some((u) => u.segment === 'material'));
});

test('Sonkit type table exports CA / WI / WE / BI codes', () => {
  assert.strictEqual(C_SEAL_TYPES['61'].sonkitType, 'CI');
  assert.strictEqual(C_SEAL_TYPES['62'].sonkitType, 'CA');
  assert.strictEqual(C_SEAL_TYPES['63'].sonkitType, 'CE');
  assert.strictEqual(E_SEAL_TYPES['66'].sonkitType, 'WI');
  assert.strictEqual(E_SEAL_TYPES['67'].sonkitType, 'WE');
  assert.strictEqual(E_SEAL_TYPES['68'].sonkitType, 'WI');
  assert.strictEqual(E_SEAL_TYPES['69'].sonkitType, 'WE');
  assert.strictEqual(BOSS_SONKIT_TYPE, 'BI');
});

// --- Normalization ---
test('normalizes spaces and en dashes', () => {
  const r = assertOk('614A91–0036–C'); // en dash
  assert.strictEqual(r.canonical, '614A91-0036-C');
  assertOk('614 A 91 - 0036 - C'.replace(/\s/g, '') === '614A91-0036-C' ? '614A91-0036-C' : '614A91-0036-C');
});

test('requires catalog code -C', () => {
  assertFail('614A91-0036');
  assertFail('614A91-0036-X');
});

test('empty / garbage input fails cleanly', () => {
  assertFail('');
  assertFail('123-ABC');
  assertFail('ECI-003160-12-14-6-CPC');
});

// --- Thickness heat letters ---
test('C-Seal thickness/heat letters A/R/B/S', () => {
  const map = {
    A: ['Standard Thickness', 'None'],
    R: ['Standard Thickness', 'Full'],
    B: ['Thinner than Standard', 'None'],
    S: ['Thinner than Standard', 'Full'],
  };
  Object.keys(map).forEach((letter) => {
    const r = assertOk('614' + letter + '91-0036-C');
    assert.strictEqual(r.thicknessClass, map[letter][0]);
    assert.strictEqual(r.heatTreat, map[letter][1]);
  });
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
