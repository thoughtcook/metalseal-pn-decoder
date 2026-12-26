#!/usr/bin/env node
'use strict';

const assert = require('assert');
const {
  decodeTrelleborg,
  generateSonkitPN,
  toSonkitPN,
  CATALOG_REF,
  TYPES,
  WALL_O,
  WALL_C,
  MATERIALS_O,
  MATERIALS_C,
  PLATINGS,
  TREATMENTS,
  SONKIT_TYPE_MAP,
} = require('../js/trelleborg-decoder.js');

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
  const result = decodeTrelleborg(pn);
  assert.strictEqual(result.ok, true, message || `expected success for ${pn}: ${result.error}`);
  assert.ok(!JSON.stringify(result).includes('NaN'), `NaN in result for ${pn}`);
  return result;
}

function assertFail(pn, message) {
  const result = decodeTrelleborg(pn);
  assert.strictEqual(result.ok, false, message || `expected failure for ${pn}`);
  assert.ok(result.error && String(result.error).length > 0, `empty error for ${pn}`);
  assert.ok(!JSON.stringify(result).includes('NaN'), `NaN in fail result for ${pn}`);
  return result;
}

// --- Verbatim catalog examples (spec §5) ---

test('MOTCG1000-1HS — metric O ordering example 1 (page 26)', () => {
  const r = assertOk('MOTCG1000-1HS');
  assert.strictEqual(r.canonical, 'MOTCG1000-1HS');
  assert.strictEqual(r.typeCode, 'MOT');
  assert.strictEqual(r.typeDesign, 'O');
  assert.strictEqual(r.wallCode, 'C');
  assert.strictEqual(r.wallClass, 'Standard');
  assert.strictEqual(r.freeHeightMm, '3.18');
  assert.strictEqual(r.wallMm, '0.51');
  assert.strictEqual(r.diaOption, 'G');
  assert.strictEqual(r.diameterRole, 'groove');
  assert.strictEqual(r.diameterValue, 100);
  assert.strictEqual(r.diameterDisplayMm, '100.00 mm');
  assert.strictEqual(r.qualityCode, '-');
  assert.strictEqual(r.qualityName, 'Standard Quality');
  assert.strictEqual(r.materialCode, 'H');
  assert.ok(/316L/.test(r.material));
  assert.strictEqual(r.platingCode, 'S');
  assert.strictEqual(r.plating, 'Silver');
  assert.ok(/3 layers/i.test(r.platingComment));
  assert.strictEqual(r.treatmentCode, '');
  assert.ok(r.diameterNote && /G↔R/.test(r.diameterNote));
});

test('MOTBR0698-1ER — metric O ordering example 2 (page 26)', () => {
  const r = assertOk('MOTBR0698-1ER');
  assert.strictEqual(r.typeCode, 'MOT');
  assert.strictEqual(r.wallCode, 'B');
  assert.strictEqual(r.freeHeightMm, '2.38');
  assert.strictEqual(r.wallMm, '0.46');
  assert.strictEqual(r.diaOption, 'R');
  assert.strictEqual(r.diameterRole, 'ring');
  assert.strictEqual(r.diameterValue, 69.8);
  assert.strictEqual(r.materialCode, 'E');
  assert.ok(/321/.test(r.material));
  assert.strictEqual(r.platingCode, 'R');
  assert.ok(/1 layer/i.test(r.platingComment));
});

test('MOTOG1500K1HS — metric O X-ray worked example (page 25)', () => {
  const r = assertOk('MOTOG1500K1HS');
  assert.strictEqual(r.canonical, 'MOTOG1500K1HS');
  assert.strictEqual(r.wallCode, 'O');
  assert.strictEqual(r.wallClass, 'Thin');
  assert.strictEqual(r.freeHeightMm, '4.76');
  assert.strictEqual(r.wallMm, '0.25');
  assert.strictEqual(r.diaOption, 'G');
  assert.strictEqual(r.diameterValue, 150);
  assert.strictEqual(r.qualityCode, 'K');
  assert.strictEqual(r.qualityName, 'X-Ray required');
  assert.strictEqual(r.materialCode, 'H');
  assert.strictEqual(r.platingCode, 'S');
});

test('MCXCG1500-1NU2 — metric C ordering example 1 (page 27)', () => {
  const r = assertOk('MCXCG1500-1NU2');
  assert.strictEqual(r.typeCode, 'MCX');
  assert.strictEqual(r.typeDesign, 'C');
  assert.strictEqual(r.wallCode, 'C');
  assert.strictEqual(r.freeHeightMm, '3.18');
  assert.strictEqual(r.wallMm, '0.51');
  assert.strictEqual(r.diaOption, 'G');
  assert.strictEqual(r.diameterValue, 150);
  assert.strictEqual(r.materialCode, 'N');
  assert.ok(/X750/.test(r.material));
  assert.strictEqual(r.platingCode, 'U');
  assert.ok(/2 layers/i.test(r.platingComment));
  assert.strictEqual(r.treatmentCode, '2');
  assert.ok(/short cycle/i.test(r.treatment));
});

test('MCYOR1050-1LR2 — metric C ordering example 2 (page 27)', () => {
  const r = assertOk('MCYOR1050-1LR2');
  assert.strictEqual(r.typeCode, 'MCY');
  assert.strictEqual(r.wallCode, 'O');
  assert.strictEqual(r.wallClass, 'Thin');
  assert.strictEqual(r.freeHeightMm, '4.76');
  assert.strictEqual(r.wallMm, '0.51');
  assert.strictEqual(r.diaOption, 'R');
  assert.strictEqual(r.diameterValue, 105);
  assert.strictEqual(r.materialCode, 'L');
  assert.ok(/718/.test(r.material));
  assert.strictEqual(r.platingCode, 'R');
  assert.strictEqual(r.treatmentCode, '2');
});

test('MOTBS1000-1HS — inch O ordering example 1 (page 30)', () => {
  const r = assertOk('MOTBS1000-1HS');
  assert.strictEqual(r.system, 'inch');
  assert.strictEqual(r.wallCode, 'B');
  assert.strictEqual(r.freeHeightIn, '.094"');
  assert.strictEqual(r.wallIn, '.018"');
  assert.strictEqual(r.diaOption, 'S');
  assert.strictEqual(r.diameterValue, 1);
  assert.strictEqual(r.diameterDisplayIn, '1.000"');
  assert.strictEqual(r.materialCode, 'H');
  assert.strictEqual(r.platingCode, 'S');
});

test('MOTCL1000-1ER — inch O ordering example 2 (page 30)', () => {
  const r = assertOk('MOTCL1000-1ER');
  assert.strictEqual(r.diaOption, 'L');
  assert.strictEqual(r.diameterValue, 10);
  assert.strictEqual(r.diameterDisplayIn, '10.000"');
  assert.strictEqual(r.wallCode, 'C');
  assert.strictEqual(r.materialCode, 'E');
  assert.strictEqual(r.platingCode, 'R');
});

test('MOTOL1000K1HS — inch O X-ray worked example (page 29)', () => {
  const r = assertOk('MOTOL1000K1HS');
  assert.strictEqual(r.wallCode, 'O');
  assert.strictEqual(r.wallClass, 'Thin');
  assert.strictEqual(r.qualityCode, 'K');
  assert.strictEqual(r.diaOption, 'L');
  assert.strictEqual(r.diameterValue, 10);
  assert.strictEqual(r.platingCode, 'S');
});

test('MCXCS5000-1NU2 — inch C ordering example 1 (page 31); U = two layers', () => {
  const r = assertOk('MCXCS5000-1NU2');
  assert.strictEqual(r.typeCode, 'MCX');
  assert.strictEqual(r.diaOption, 'S');
  assert.strictEqual(r.diameterValue, 5);
  assert.strictEqual(r.diameterDisplayIn, '5.000"');
  assert.strictEqual(r.materialCode, 'N');
  assert.strictEqual(r.platingCode, 'U');
  assert.ok(/2 layers/i.test(r.platingComment)); // caption mismatch: decode U as two layers
  assert.strictEqual(r.treatmentCode, '2');
});

test('MCYBL1100-1LR2 — inch C ordering example 2 (page 31)', () => {
  const r = assertOk('MCYBL1100-1LR2');
  assert.strictEqual(r.typeCode, 'MCY');
  assert.strictEqual(r.wallCode, 'B');
  assert.strictEqual(r.diaOption, 'L');
  assert.strictEqual(r.diameterValue, 11);
  assert.strictEqual(r.diameterDisplayIn, '11.000"');
  assert.ok(r.diameterNote && /inside diameter/i.test(r.diameterNote));
  assert.strictEqual(r.materialCode, 'L');
  assert.strictEqual(r.platingCode, 'R');
  assert.strictEqual(r.treatmentCode, '2');
});

test('Converted equivalents decode: MOTCR0995-1HS, MCXCR1495-1NU2, MCYOG1046-1LR2', () => {
  const a = assertOk('MOTCR0995-1HS');
  assert.strictEqual(a.diameterValue, 99.5);
  assert.strictEqual(a.diaOption, 'R');
  const b = assertOk('MCXCR1495-1NU2');
  assert.strictEqual(b.diameterValue, 149.5);
  const c = assertOk('MCYOG1046-1LR2');
  assert.strictEqual(c.diameterValue, 104.6);
  assert.strictEqual(c.diaOption, 'G');
});

// --- Constructed samples ---

test('MOVBR0698-1ER — constructed vented ID', () => {
  const r = assertOk('MOVBR0698-1ER');
  assert.strictEqual(r.typeCode, 'MOV');
  assert.ok(/vented ID/i.test(r.typeName));
  assert.strictEqual(r.diameterValue, 69.8);
});

test('MOWBR0698-1ER — constructed vented OD', () => {
  const r = assertOk('MOWBR0698-1ER');
  assert.strictEqual(r.typeCode, 'MOW');
  assert.ok(/vented OD/i.test(r.typeName));
});

test('MOTAR0150-1H — non-plated (plating omitted)', () => {
  const r = assertOk('MOTAR0150-1H');
  assert.strictEqual(r.platingCode, '');
  assert.strictEqual(r.plating, 'Non-plated');
  assert.strictEqual(r.materialCode, 'H');
  assert.strictEqual(r.diameterValue, 15);
});

test('Aerospace quality A on O and C', () => {
  const o = assertOk('MOTCG1000A1HS');
  assert.strictEqual(o.qualityCode, 'A');
  assert.strictEqual(o.qualityName, 'Aerospace use');
  const c = assertOk('MCXCG1500A1NU2');
  assert.strictEqual(c.qualityCode, 'A');
});

test('Missing hyphen tolerance for standard quality', () => {
  const r = assertOk('MOTCG10001HS');
  assert.strictEqual(r.canonical, 'MOTCG1000-1HS');
  assert.strictEqual(r.qualityCode, '-');
});

test('Lowercase and spaced preferred-size form with material filled', () => {
  const r = assertOk('mot c g1000-1hs');
  assert.strictEqual(r.canonical, 'MOTCG1000-1HS');
});

test('Material placeholder underscore', () => {
  const r = assertOk('MOTAR0150-1_');
  assert.strictEqual(r.materialPlaceholder, true);
  assert.ok(/placeholder/i.test(r.material));
  assert.strictEqual(r.platingCode, '');
});

test('Inconel 600 + wall F uses reduced wall thickness', () => {
  const r = assertOk('MOTFG1000-1MS');
  assert.strictEqual(r.wallCode, 'F');
  assert.strictEqual(r.materialCode, 'M');
  assert.strictEqual(r.wallMm, '0.81');
  assert.ok(r.wallNote && /Inconel/i.test(r.wallNote));
});

// --- Invalid / unlisted ---

test('rejects empty / null', () => {
  assertFail('');
  assertFail(null);
  assertFail('   ');
});

test('rejects K quality on Wills Rings C', () => {
  assertFail('MCXCG1500K1NU2');
});

test('rejects Q plating on C as hard-fail only when structurally wrong — Q on C flags platingListed false', () => {
  // Spec: do not decode Q on C as a standard code; flag it.
  // Our decoder accepts structure but sets platingListed=false with note.
  const r = assertOk('MCXCG1500-1NQ2');
  assert.strictEqual(r.platingCode, 'Q');
  assert.strictEqual(r.platingListed, false);
  assert.ok(r.platingNote && /O only|silver/i.test(r.platingNote));
});

test('rejects C without treatment', () => {
  assertFail('MCXCG1500-1NU');
});

test('rejects O with treatment digit', () => {
  assertFail('MOTCG1000-1HS2');
});

test('rejects wall F on C', () => {
  assertFail('MCXFG1500-1NU2');
});

test('rejects O material on C and C material on O', () => {
  assertFail('MOTCG1000-1NS'); // N is C-only
  assertFail('MCXCG1500-1HU2'); // H is O-only
});

test('rejects garbage and truncated', () => {
  assertFail('ECI-003160-12-14-6-CPC');
  assertFail('MOTCG1000');
  assertFail('123-ABC');
  assertFail('MOTCG1000-1HSX'); // trailing junk
});

test('rejects both hyphen and K', () => {
  assertFail('MOTCG1000-K1HS');
});

// --- Sonkit conversion ---

test('Sonkit type map: MOT→OGI, MOV→OVI, MOW→OVE, MCX→CI, MCY→CE', () => {
  assert.strictEqual(SONKIT_TYPE_MAP.MOT, 'OGI');
  assert.strictEqual(SONKIT_TYPE_MAP.MOV, 'OVI');
  assert.strictEqual(SONKIT_TYPE_MAP.MOW, 'OVE');
  assert.strictEqual(SONKIT_TYPE_MAP.MCX, 'CI');
  assert.strictEqual(SONKIT_TYPE_MAP.MCY, 'CE');
});

test('Sonkit MOTCG1000-1HS → OGI with confirmed SS316L and groove-size caveat', () => {
  const s = generateSonkitPN('MOTCG1000-1HS');
  assert.strictEqual(s.ok, true);
  assert.ok(s.pn.startsWith('OGI-'));
  assert.ok(/OD100\.00\*3\.18\*0\.51mm/.test(s.pn), s.pn);
  assert.ok(/SS316L/.test(s.pn), s.pn);
  assert.ok(/AH/.test(s.pn));
  assert.ok(/Ag75\/88/.test(s.pn), s.pn); // 0.075–0.088 mm → microns
  assert.ok(!s.unmapped.some((u) => u.segment === 'material' && u.willsCode === 'H'));
  assert.ok(s.unmapped.some((u) => u.segment === 'size'));
});

test('Sonkit MOV/MOW types', () => {
  const v = generateSonkitPN('MOVBR0698-1ER');
  assert.ok(v.pn.startsWith('OVI-'));
  const w = generateSonkitPN('MOWBR0698-1ER');
  assert.ok(w.pn.startsWith('OVE-'));
  assert.ok(/ID/.test(w.parts.size), 'OVE uses ID diaType');
});

test('Sonkit MCXCG1500-1NU2 → CI with AH and Ag50/63', () => {
  const s = generateSonkitPN('MCXCG1500-1NU2');
  assert.ok(s.pn.startsWith('CI-'));
  assert.ok(/Alloy750/.test(s.pn), s.pn);
  assert.ok(/-AH-/.test(s.pn), s.pn);
  assert.ok(/Ag50\/63/.test(s.pn), s.pn);
  assert.ok(!s.notes.some((n) => /not yet confirmed/i.test(n)));
  assert.ok(!s.unmapped.some((u) => u.segment === 'type'));
});

test('Sonkit MCYOR1050-1LR2 → CE ID Alloy718', () => {
  const s = generateSonkitPN('MCYOR1050-1LR2');
  assert.ok(s.pn.startsWith('CE-'));
  assert.ok(/ID105\.00/.test(s.pn), s.pn);
  assert.ok(/Alloy718/.test(s.pn));
  assert.ok(/Ag25\/38/.test(s.pn), s.pn);
});

test('Sonkit non-plated → coating 00', () => {
  const s = generateSonkitPN('MOTAR0150-1H');
  assert.ok(/-00$/.test(s.pn), s.pn);
});

test('Sonkit treatment 1→WH, 4→SAAH, 5→SAAH; 3 pass-through', () => {
  assert.ok(/-WH-/.test(generateSonkitPN('MCXCG1500-1NU1').pn));
  assert.ok(/-SAAH-/.test(generateSonkitPN('MCXCG1500-1NU4').pn));
  const t5 = generateSonkitPN('MCXCG1500-1LU5');
  assert.ok(/-SAAH-/.test(t5.pn), t5.pn);
  assert.ok(!/-NACE-/.test(t5.pn), t5.pn);
  assert.ok(!t5.unmapped.some((u) => u.segment === 'ht'));
  const t3 = generateSonkitPN('MCXCG1500-1NU3');
  assert.ok(/-3-/.test(t3.pn), t3.pn);
  assert.ok(t3.unmapped.some((u) => u.segment === 'ht' && u.willsCode === '3'));
});

test('Sonkit material H → confirmed SS316L (no unmapped flag)', () => {
  const s = generateSonkitPN('MOTBS1000-1HS');
  assert.ok(/SS316L/.test(s.pn), s.pn);
  assert.ok(!s.unmapped.some((u) => u.segment === 'material'));
});

test('Sonkit MOTBS1000-1HS inch converts diameter to mm', () => {
  const s = generateSonkitPN('MOTBS1000-1HS');
  assert.ok(s.pn.startsWith('OGI-'));
  assert.ok(/OD25\.40\*2\.38\*0\.46mm/.test(s.pn), s.pn);
});

test('toSonkitPN rejects undecoded input', () => {
  const s = toSonkitPN({ ok: false, error: 'x' });
  assert.strictEqual(s.ok, false);
});

// --- Catalog tables sanity ---

test('catalog tables export expected codes', () => {
  assert.ok(CATALOG_REF.includes('9900247GBGA0425'));
  assert.deepStrictEqual(Object.keys(TYPES).sort(), ['MCX', 'MCY', 'MOT', 'MOV', 'MOW']);
  assert.ok(WALL_O.F && !WALL_C.F);
  assert.deepStrictEqual(Object.keys(MATERIALS_O).sort(), ['E', 'H', 'M']);
  assert.deepStrictEqual(Object.keys(MATERIALS_C).sort(), ['L', 'N']);
  assert.deepStrictEqual(Object.keys(PLATINGS).sort(), ['Q', 'R', 'S', 'U']);
  assert.deepStrictEqual(Object.keys(TREATMENTS).sort(), ['1', '2', '3', '4', '5']);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
