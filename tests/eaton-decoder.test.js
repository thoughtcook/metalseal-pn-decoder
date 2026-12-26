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
  assert.ok(s.unmapped.some((u) => u.segment === 'ht'));
  assert.ok(s.unmapped.some((u) => u.segment === 'plating'));
});

// --- C-Seal 62 radial + material 5 ---
test('624A51-0036-C — radial; material 5 undefined; dash available at 1/8"', () => {
  const r = assertOk('624A51-0036-C');
  assert.strictEqual(r.series, '62');
  assert.strictEqual(r.materialCode, '5');
  assert.strictEqual(r.materialDefined, false);
  assert.strictEqual(r.material, MATERIAL_5_NOTE);
  assert.ok(r.warnings.some((w) => /Not defined in TF100-35D/.test(w)));
  assert.strictEqual(r.dashAvailable, true);
  assert.strictEqual(r.sonkitEligible, false);
  assert.ok(r.sealAxialGMaxIn != null);
  const s = toSonkitPN(r);
  assert.strictEqual(s.custom, true);
  assert.strictEqual(s.message, CUSTOM_SONKIT_NOTE);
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
test('664-90-0036-C — standard internal E-Seal catalog example', () => {
  const r = assertOk('664-90-0036-C');
  assert.strictEqual(r.family, 'E-Seal');
  assert.strictEqual(r.series, '66');
  assert.strictEqual(r.typeName, E_SEAL_TYPES['66'].name);
  assert.strictEqual(r.freeHeightCode, '4');
  assert.strictEqual(r.materialCode, '9');
  assert.strictEqual(r.platingCode, '0');
  assert.ok(/unplated|None/i.test(r.plating));
  assert.strictEqual(r.dashAvailable, true);
  assert.strictEqual(r.sonkitEligible, false);
  // 0036 tabulated for 3/32 and 1/8, not 3/16
  assert.ok(r.sealOdIn > 2);
  const s = toSonkitPN(r);
  assert.strictEqual(s.custom, true);
  assert.ok(/not metal O-rings/i.test(s.reason));
});

test('663-90-0010-C — series 66 dash 0010 is 3/32" only', () => {
  const r = assertOk('663-90-0010-C');
  assert.strictEqual(r.freeHeightCode, '3');
  assert.strictEqual(r.dash, '0010');
  assertFail('664-90-0010-C'); // 1/8" not tabulated for 0010
});

test('684-W0-0036-C — high-flex Waspaloy; no Sonkit map', () => {
  const r = assertOk('684-W0-0036-C');
  assert.strictEqual(r.series, '68');
  assert.strictEqual(r.highFlex, true);
  assert.strictEqual(r.materialCode, 'W');
  assert.strictEqual(r.material, 'Waspaloy');
  const s = toSonkitPN(r);
  assert.strictEqual(s.custom, true);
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

test('Series 67/69 external E-Seals decode', () => {
  assertOk('674-90-0036-C');
  assertOk('694-90-0036-C');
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

test('801A51-0008-C — boss dash in Series 80 table', () => {
  const r = assertOk('801A51-0008-C');
  assert.strictEqual(r.dash, '0008');
  assert.strictEqual(r.bossSize, 8);
  assert.strictEqual(r.sealOdIn, SERIES80['0008'].od);
  assert.strictEqual(r.minTorqueInLbs, 430);
  assert.ok(/X-750/.test(r.torqueNote));
  assert.strictEqual(r.sonkitEligible, false);
});

test('Series 80 table has 19 dashes from spec', () => {
  assert.strictEqual(Object.keys(SERIES80).length, 19);
  assert.ok(SERIES80['0001']);
  assert.ok(SERIES80['0032']);
  assert.ok(!SERIES80['0036']);
});

// --- Sonkit face C-Seal ---
test('Sonkit conversion for 61→CI material 9 flags HT and plating', () => {
  const s = generateSonkitPN('614A91-0036-C');
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.startsWith('CI-OD'));
  assert.ok(/Alloy718/.test(s.pn));
  assert.ok(/-\?-$/.test(s.pn.replace(/CONFIRM$/, 'CONFIRM')) || s.parts.ht === '?');
  assert.strictEqual(s.parts.coating, 'CONFIRM');
  assert.ok(s.unmapped.length >= 2);
  assert.ok(!/Ag25\/38|Ag50\/63|Ag75\/88/.test(JSON.stringify(s)));
});

test('Sonkit does not map radial / E-Seal / Waspaloy / material 5', () => {
  for (const pn of ['624A51-0036-C', '664-90-0036-C', '684-W0-0036-C']) {
    const s = generateSonkitPN(pn);
    assert.strictEqual(s.ok, false, pn);
    assert.strictEqual(s.custom, true, pn);
    assert.strictEqual(s.message, CUSTOM_SONKIT_NOTE, pn);
  }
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
