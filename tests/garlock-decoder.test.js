/**
 * Catalog-verified tests for Garlock Helicoflex Metal O-Rings decoder (MOR 4).
 * Samples and expected fields come from Catalog Reference MOR 4 (PDF page 8 / printed p. 6).
 */
'use strict';

const assert = require('assert');
const path = require('path');
const {
  decodeGarlock,
  generateSonkitPN,
  toSonkitPN,
  SONKIT_TYPE_MAP,
  SONKIT_MATERIAL_MAP,
  SONKIT_DEFAULT_HT,
} = require(path.join(__dirname, '..', 'js', 'garlock-decoder.js'));

function assertOk(pn, message) {
  const result = decodeGarlock(pn);
  assert.strictEqual(result.ok, true, message || `expected success for ${pn}: ${result.error}`);
  return result;
}

function assertFail(pn, message) {
  const result = decodeGarlock(pn);
  assert.strictEqual(result.ok, false, message || `expected failure for ${pn}`);
  assert.ok(result.error && String(result.error).length > 0, 'error message required');
  const json = JSON.stringify(result);
  assert.ok(!json.includes('NaN'), `NaN must not appear for ${pn}: ${json}`);
  return result;
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

console.log('Garlock Helicoflex Metal O-Rings decoder (MOR 4)\n');

// --- Verbatim catalog example ---

test('U2312-03625SEA — verbatim MOR 4 page 8 example', () => {
  const r = assertOk('U2312-03625SEA');
  assert.strictEqual(r.canonical, 'U2312-03625SEA');
  assert.strictEqual(r.prefix, 'U');
  assert.strictEqual(r.prefixName, 'Metal O-Ring');
  assert.strictEqual(r.materialCode, '2');
  assert.strictEqual(r.material, 'Stainless Steel 321');
  assert.strictEqual(r.materialListed, true);
  assert.strictEqual(r.tubingOdCode, '3');
  assert.strictEqual(r.tubingOdFraction, '3/32"');
  assert.strictEqual(r.tubingOdMm, '2.38');
  assert.strictEqual(r.tubingOdInStandardTable, true);
  assert.strictEqual(r.wallCode, '12');
  assert.strictEqual(r.wallInches, '.012"');
  assert.strictEqual(r.wallMm, '0.30');
  assert.strictEqual(r.loadClass, 'Medium');
  assert.strictEqual(r.odCode, '03625');
  assert.strictEqual(r.odInches, '3.625"');
  assert.strictEqual(r.odMm, '92.08');
  assert.strictEqual(r.typeCode, 'SE');
  assert.strictEqual(r.type, 'Self-energized on ID');
  assert.ok(/100\s*PSI|1800/i.test(r.typeGuidance));
  assert.strictEqual(r.coatingCode, 'A');
  assert.strictEqual(r.coating, 'Silver');
  assert.strictEqual(r.coatingThicknessIn, '.001/.002"');
  assert.strictEqual(r.coatingThicknessMm, '0.03/0.05 mm');
  assert.strictEqual(r.coatingListed, true);
  assert.strictEqual(r.catalogRef, 'MOR 4');
});

test('U2312-03625 SEA — spaced form equals canonical', () => {
  const spaced = assertOk('U2312-03625 SEA');
  const compact = assertOk('U2312-03625SEA');
  assert.strictEqual(spaced.canonical, 'U2312-03625SEA');
  assert.strictEqual(spaced.materialCode, compact.materialCode);
  assert.strictEqual(spaced.typeCode, compact.typeCode);
  assert.strictEqual(spaced.coatingCode, compact.coatingCode);
  assert.strictEqual(spaced.odInches, compact.odInches);
});

test('case-insensitive input normalizes to uppercase', () => {
  const r = assertOk('u2312-03625sea');
  assert.strictEqual(r.canonical, 'U2312-03625SEA');
  assert.strictEqual(r.materialCode, '2');
  assert.strictEqual(r.typeCode, 'SE');
  assert.strictEqual(r.coatingCode, 'A');
});

// --- Constructed samples (MOR 4 page 8 codes only) ---

test('U5312-03625SEB — Alloy 600 + Silver B', () => {
  const r = assertOk('U5312-03625SEB');
  assert.strictEqual(r.materialCode, '5');
  assert.strictEqual(r.material, 'Alloy 600');
  assert.strictEqual(r.coatingCode, 'B');
  assert.strictEqual(r.coating, 'Silver');
  assert.strictEqual(r.coatingThicknessIn, '.002/.003"');
  assert.strictEqual(r.coatingThicknessMm, '0.05/0.08 mm');
});

test('U6312-03625PFD — Alloy X-750 + Pressure Filled + Teflon D', () => {
  const r = assertOk('U6312-03625PFD');
  assert.strictEqual(r.materialCode, '6');
  assert.strictEqual(r.material, 'Alloy X-750');
  assert.strictEqual(r.typeCode, 'PF');
  assert.strictEqual(r.type, 'Pressure Filled');
  assert.ok(/600\s*PSI|800|2000/i.test(r.typeGuidance));
  assert.strictEqual(r.coatingCode, 'D');
  assert.strictEqual(r.coating, 'Teflon');
  assert.strictEqual(r.coatingThicknessIn, '.001/.003"');
});

test('U7312-03625NPE — SS 304 + NP + Teflon E', () => {
  const r = assertOk('U7312-03625NPE');
  assert.strictEqual(r.materialCode, '7');
  assert.strictEqual(r.material, 'Stainless Steel 304');
  assert.strictEqual(r.typeCode, 'NP');
  assert.strictEqual(r.type, 'Not self-energized, not pressure filled');
  assert.ok(/vacuum|100\s*PSI/i.test(r.typeGuidance));
  assert.strictEqual(r.coatingCode, 'E');
  assert.strictEqual(r.coating, 'Teflon');
  assert.strictEqual(r.coatingThicknessIn, '.003/.004"');
});

test('U8312-03625SON — SS 316 + SO + None', () => {
  const r = assertOk('U8312-03625SON');
  assert.strictEqual(r.materialCode, '8');
  assert.strictEqual(r.material, 'Stainless Steel 316');
  assert.strictEqual(r.typeCode, 'SO');
  assert.strictEqual(r.type, 'Self-energized on OD');
  assert.strictEqual(r.coatingCode, 'N');
  assert.strictEqual(r.coating, 'None');
  assert.strictEqual(r.coatingThicknessIn, null);
});

test('U9312-03625SXT — SS 347 + SX + Nickel T', () => {
  const r = assertOk('U9312-03625SXT');
  assert.strictEqual(r.materialCode, '9');
  assert.strictEqual(r.material, 'Stainless Steel 347');
  assert.strictEqual(r.typeCode, 'SX');
  assert.strictEqual(r.type, 'Self-energized as specified');
  assert.strictEqual(r.coatingCode, 'T');
  assert.strictEqual(r.coating, 'Nickel');
  assert.strictEqual(r.coatingThicknessIn, '.001/.002"');
});

test('UX312-03625SEA — material As Specified', () => {
  const r = assertOk('UX312-03625SEA');
  assert.strictEqual(r.materialCode, 'X');
  assert.strictEqual(r.material, 'As Specified');
  assert.strictEqual(r.materialListed, true);
});

test('U8420-05000SON — tubing OD 4 (1/8"), wall 20 Medium, OD 5.000"', () => {
  const r = assertOk('U8420-05000SON');
  assert.strictEqual(r.materialCode, '8');
  assert.strictEqual(r.tubingOdCode, '4');
  assert.strictEqual(r.tubingOdFraction, '1/8"');
  assert.strictEqual(r.tubingOdInStandardTable, true);
  assert.strictEqual(r.wallCode, '20');
  assert.strictEqual(r.wallInches, '.020"');
  assert.strictEqual(r.loadClass, 'Medium');
  assert.strictEqual(r.odCode, '05000');
  assert.strictEqual(r.odInches, '5.000"');
  assert.strictEqual(r.typeCode, 'SO');
  assert.strictEqual(r.coatingCode, 'N');
});

// --- All materials / types / coatings listed ---

test('all MOR 4 material codes decode', () => {
  const expected = {
    '2': 'Stainless Steel 321',
    '5': 'Alloy 600',
    '6': 'Alloy X-750',
    '7': 'Stainless Steel 304',
    '8': 'Stainless Steel 316',
    '9': 'Stainless Steel 347',
    X: 'As Specified',
  };
  for (const [code, name] of Object.entries(expected)) {
    const r = assertOk(`U${code}312-03625SEA`);
    assert.strictEqual(r.materialCode, code);
    assert.strictEqual(r.material, name);
    assert.strictEqual(r.materialListed, true);
  }
});

test('all MOR 4 type codes decode with guidance', () => {
  const types = {
    SE: /Self-energized on ID/i,
    PF: /Pressure Filled/i,
    NP: /Not self-energized/i,
    SO: /Self-energized on OD/i,
    SX: /Self-energized as specified/i,
  };
  for (const [code, re] of Object.entries(types)) {
    const r = assertOk(`U2312-03625${code}A`);
    assert.strictEqual(r.typeCode, code);
    assert.ok(re.test(r.type), `type text for ${code}`);
    assert.ok(r.typeGuidance && r.typeGuidance.length > 0, `guidance for ${code}`);
    assert.strictEqual(r.typeListed, true);
  }
});

test('all MOR 4 coating codes decode', () => {
  const coats = {
    A: { name: 'Silver', inches: '.001/.002"' },
    B: { name: 'Silver', inches: '.002/.003"' },
    D: { name: 'Teflon', inches: '.001/.003"' },
    E: { name: 'Teflon', inches: '.003/.004"' },
    N: { name: 'None', inches: null },
    T: { name: 'Nickel', inches: '.001/.002"' },
  };
  for (const [code, exp] of Object.entries(coats)) {
    const r = assertOk(`U2312-03625SE${code}`);
    assert.strictEqual(r.coatingCode, code);
    assert.strictEqual(r.coating, exp.name);
    assert.strictEqual(r.coatingThicknessIn, exp.inches);
    assert.strictEqual(r.coatingListed, true);
  }
});

// --- Standard tubing OD / wall thickness table (printed p. 6) ---

test('standard tubing OD codes 1,2,3,4,5,6,8 with fractions', () => {
  const map = {
    '1': '1/32"',
    '2': '1/16"',
    '3': '3/32"',
    '4': '1/8"',
    '5': '5/32"',
    '6': '3/16"',
    '8': '1/4"',
  };
  for (const [code, frac] of Object.entries(map)) {
    const r = assertOk(`U2${code}12-03625SEA`);
    assert.strictEqual(r.tubingOdCode, code);
    assert.strictEqual(r.tubingOdFraction, frac);
    assert.strictEqual(r.tubingOdInStandardTable, true);
    assert.ok(r.tubingOdInches, `inches for tubing ${code}`);
    assert.ok(r.tubingOdMm, `mm for tubing ${code}`);
  }
});

test('tubing OD 7 and 9 decode as d/32" with non-standard note', () => {
  const r7 = assertOk('U2712-03625SEA');
  assert.strictEqual(r7.tubingOdCode, '7');
  assert.strictEqual(r7.tubingOdFraction, '7/32"');
  assert.strictEqual(r7.tubingOdInStandardTable, false);
  assert.ok(/not in the standard MOR 4 tubing table/i.test(r7.tubingOdNote));

  const r9 = assertOk('U2912-03625SEA');
  assert.strictEqual(r9.tubingOdCode, '9');
  assert.strictEqual(r9.tubingOdFraction, '9/32"');
  assert.strictEqual(r9.tubingOdInStandardTable, false);
  assert.ok(/not in the standard MOR 4 tubing table/i.test(r9.tubingOdNote));
});

test('load class only when exact (tubing OD, wall) cell matches MOR 4 table', () => {
  // 3/32" row: Thin .010, Medium .012, Heavy .018
  assert.strictEqual(assertOk('U2310-03625SEA').loadClass, 'Thin');
  assert.strictEqual(assertOk('U2312-03625SEA').loadClass, 'Medium');
  assert.strictEqual(assertOk('U2318-03625SEA').loadClass, 'Heavy');
  // Non-matching wall for tubing 3 → no load class
  assert.strictEqual(assertOk('U2314-03625SEA').loadClass, null);
  // 1/32" row: Thin .006, Medium .010, no Heavy
  assert.strictEqual(assertOk('U2106-03625SEA').loadClass, 'Thin');
  assert.strictEqual(assertOk('U2110-03625SEA').loadClass, 'Medium');
  assert.strictEqual(assertOk('U2114-03625SEA').loadClass, null);
  // 5/32" row: no Thin, Medium .020, Heavy .025
  assert.strictEqual(assertOk('U2520-03625SEA').loadClass, 'Medium');
  assert.strictEqual(assertOk('U2525-03625SEA').loadClass, 'Heavy');
  assert.strictEqual(assertOk('U2510-03625SEA').loadClass, null);
  // tubing 7 not in table → never a load class
  assert.strictEqual(assertOk('U2712-03625SEA').loadClass, null);
});

// --- Unlisted / invalid codes ---

test('unlisted material code is flagged (not guessed)', () => {
  const r = assertOk('U1312-03625SEA');
  assert.strictEqual(r.materialCode, '1');
  assert.strictEqual(r.materialListed, false);
  assert.ok(/not listed in MOR 4|contact.*engineering/i.test(r.materialNote || r.material || ''));
});

test('unlisted coating C is flagged', () => {
  const r = assertOk('U2312-03625SEC');
  assert.strictEqual(r.coatingCode, 'C');
  assert.strictEqual(r.coatingListed, false);
  assert.ok(/not listed in MOR 4/i.test(r.coatingNote || r.coating || ''));
});

test('unlisted type code is flagged', () => {
  const r = assertOk('U2312-03625XXA');
  assert.strictEqual(r.typeCode, 'XX');
  assert.strictEqual(r.typeListed, false);
  assert.ok(/not listed in MOR 4/i.test(r.typeNote || r.type || ''));
});

test('malformed and partial inputs fail gracefully', () => {
  assertFail('');
  assertFail('   ');
  assertFail('U2312');
  assertFail('U2312-03625');
  assertFail('U2312-03625SE');
  assertFail('2312-03625SEA');
  assertFail('X2312-03625SEA');
  assertFail('U2312-0362SEA');
  assertFail('abc');
  assertFail(null);
  assertFail(undefined);
});

test('partial garbage does not yield NaN fields', () => {
  const cases = [
    'U2312-03625SEA-EXTRA',
    'U2AB2-03625SEA',
    'U2312-ABCDESEA',
    'U2312 03625SEA',
    'C-RING-MCR',
  ];
  for (const pn of cases) {
    const r = decodeGarlock(pn);
    const json = JSON.stringify(r);
    assert.ok(!json.includes('NaN'), `NaN in ${pn}: ${json}`);
  }
});

test('ID-controlled note is present on successful decode', () => {
  const r = assertOk('U2312-03625SEA');
  assert.ok(/I\.?D\.?-controlled|contact.*engineering/i.test(r.odNote));
});

test('catalog scope notes Metal C-Rings out of scope', () => {
  const r = assertOk('U2312-03625SEA');
  assert.ok(/MCR|C-Ring/i.test(r.scopeNote));
});

// --- Sonkit equivalent PN conversion (Parker/HTMS convention) ---

console.log('\nSonkit equivalent conversion\n');

test('U2312-03625SEA → OVI-OD92.08*2.38*0.30mm-SS321-AH-Ag25/51', () => {
  const r = generateSonkitPN('U2312-03625SEA');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OVI-OD92.08*2.38*0.30mm-SS321-AH-Ag25/51');
  assert.strictEqual(r.parts.type, 'OVI');
  assert.strictEqual(r.parts.material, 'SS321');
  assert.strictEqual(r.parts.ht, 'AH');
  assert.strictEqual(r.parts.coating, 'Ag25/51');
  assert.strictEqual(r.unmapped.length, 0);
});

test('U6312-03625PFD → OGI-…-Alloy750-AH-PTFE', () => {
  const r = generateSonkitPN('U6312-03625PFD');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OGI-OD92.08*2.38*0.30mm-Alloy750-AH-PTFE');
  assert.strictEqual(r.parts.type, 'OGI');
  assert.strictEqual(r.parts.material, 'Alloy750');
  assert.strictEqual(r.parts.coating, 'PTFE');
  assert.ok(!r.notes.some((n) => /OP|OR ambiguity|confirm if OR/i.test(n)));
});

test('U8312-03625SON → OVE-…-SS316-AH-00', () => {
  const r = generateSonkitPN('U8312-03625SON');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OVE-OD92.08*2.38*0.30mm-SS316-AH-00');
  assert.strictEqual(r.parts.type, 'OVE');
  assert.strictEqual(r.parts.coating, '00');
  assert.ok(r.parts.size.startsWith('OD'), 'MOR 4 OD retained for OVE-mapped size');
});

test('U5312-03625SEB → OVI-…-Alloy600-AH-Ag51/76', () => {
  const r = generateSonkitPN('U5312-03625SEB');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OVI-OD92.08*2.38*0.30mm-Alloy600-AH-Ag51/76');
  assert.strictEqual(r.parts.type, 'OVI');
  assert.strictEqual(r.parts.material, 'Alloy600');
  assert.strictEqual(r.parts.coating, 'Ag51/76');
});

test('U9312-03625SXT → SX unmapped type + Ni25/51 coating', () => {
  const r = generateSonkitPN('U9312-03625SXT');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'SX-OD92.08*2.38*0.30mm-SS347-AH-Ni25/51');
  assert.strictEqual(r.parts.type, 'SX');
  assert.strictEqual(r.parts.material, 'SS347');
  assert.strictEqual(r.parts.coating, 'Ni25/51');
  assert.ok(r.unmapped.some((u) => u.segment === 'type' && u.garlockCode === 'SX'));
});

test('toSonkitPN accepts a decode result directly', () => {
  const decoded = decodeGarlock('U2312-03625SEA');
  const r = toSonkitPN(decoded);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OVI-OD92.08*2.38*0.30mm-SS321-AH-Ag25/51');
});

test('U7312-03625NPE → OI-…-SS304-AH-PTFE', () => {
  const r = generateSonkitPN('U7312-03625NPE');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OI-OD92.08*2.38*0.30mm-SS304-AH-PTFE');
  assert.strictEqual(r.parts.type, 'OI');
  assert.strictEqual(r.parts.material, 'SS304');
  assert.strictEqual(r.parts.coating, 'PTFE');
});

test('material X (As Specified) is flagged unmapped', () => {
  const r = generateSonkitPN('UX312-03625SEA');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.parts.material, 'AsSpecified');
  assert.ok(r.unmapped.some((u) => u.segment === 'material' && u.garlockCode === 'X'));
});

test('unlisted material code passes through and is flagged', () => {
  const r = generateSonkitPN('U1312-03625SEA');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.parts.material, '1');
  assert.ok(r.unmapped.some((u) => u.segment === 'material' && u.garlockCode === '1'));
});

test('unlisted coating C passes through and is flagged', () => {
  const r = generateSonkitPN('U2312-03625SEC');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.parts.coating, 'C');
  assert.ok(r.unmapped.some((u) => u.segment === 'coating' && u.garlockCode === 'C'));
});

test('invalid Garlock PN fails Sonkit conversion', () => {
  const r = generateSonkitPN('not-a-pn');
  assert.strictEqual(r.ok, false);
  assert.ok(r.error && r.error.length > 0);
});

test('Sonkit type maps use Johnny-confirmed HTMS O-Ring codes', () => {
  assert.strictEqual(SONKIT_TYPE_MAP.SE, 'OVI');
  assert.strictEqual(SONKIT_TYPE_MAP.SO, 'OVE');
  assert.strictEqual(SONKIT_TYPE_MAP.PF, 'OGI');
  assert.strictEqual(SONKIT_TYPE_MAP.NP, 'OI');
  assert.strictEqual(SONKIT_TYPE_MAP.SX, undefined);
  assert.strictEqual(SONKIT_MATERIAL_MAP['2'], 'SS321');
  assert.strictEqual(SONKIT_MATERIAL_MAP['6'], 'Alloy750');
  assert.strictEqual(SONKIT_MATERIAL_MAP.X, undefined);
  assert.strictEqual(SONKIT_DEFAULT_HT, 'AH');
});

test('size uses format2Dec and includes wall when present', () => {
  const r = generateSonkitPN('U8420-05000SON');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.pn, 'OVE-OD127.00*3.18*0.51mm-SS316-AH-00');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
