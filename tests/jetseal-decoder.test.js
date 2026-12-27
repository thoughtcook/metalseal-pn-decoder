/**
 * Catalog-verified tests for JETSEAL Metallic Seals decoder (JETCAT No. 02–05).
 */
'use strict';

const assert = require('assert');
const path = require('path');
const {
  decodeJetseal,
  generateSonkitPN,
  buildRfqContext,
  GEOMETRIES,
  C_CROSS_SECTIONS,
  E_CROSS_SECTIONS,
  V_CROSS_SECTIONS,
  OMEGA_CROSS_SECTIONS,
  MATERIALS,
  HEAT_TREATS,
  PLATINGS,
  SONKIT_PENDING_NOTE,
} = require(path.join(__dirname, '..', 'js', 'jetseal-decoder.js'));

function assertOk(pn, message) {
  const result = decodeJetseal(pn);
  assert.strictEqual(result.ok, true, message || `expected success for ${pn}: ${result.error}`);
  return result;
}

function assertFail(pn, message) {
  const result = decodeJetseal(pn);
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

console.log('JETSEAL Metallic Seals decoder (JETCAT No. 02–05)\n');

test('JCI 02707-030101-SSA — C-Seal catalog example', () => {
  const r = assertOk('JCI 02707-030101-SSA');
  assert.strictEqual(r.canonical, 'JCI 02707-030101-SSA');
  assert.strictEqual(r.geometryCode, 'CI');
  assert.strictEqual(r.family, 'C-Seal');
  assert.strictEqual(r.catalog, 'JETCAT No. 02');
  assert.strictEqual(r.pressure, 'Internal');
  assert.strictEqual(r.diameterCode, '02707');
  assert.strictEqual(r.diameterInches, '2.707"');
  assert.strictEqual(r.diameterMm, '68.76');
  assert.strictEqual(r.diameterMeaning, 'Maximum External OD');
  assert.strictEqual(r.crossSectionCode, '03');
  assert.strictEqual(r.crossSectionNom, '1/16"');
  assert.strictEqual(r.materialThickness, '.007"');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.material, 'Alloy 718');
  assert.strictEqual(r.heatTreatCode, '01');
  assert.strictEqual(r.platingCode, 'SSA');
  assert.strictEqual(r.plating, 'Silver');
  assert.strictEqual(r.platingThickness, '.0005–.0010"');
  assert.strictEqual(r.unplated, false);
});

test('JEI 04249-010101-SSA — E-Seal High Deflection catalog example', () => {
  const r = assertOk('JEI 04249-010101-SSA');
  assert.strictEqual(r.canonical, 'JEI 04249-010101-SSA');
  assert.strictEqual(r.geometryCode, 'EI');
  assert.strictEqual(r.family, 'E-Seal');
  assert.strictEqual(r.series, 'JE');
  assert.strictEqual(r.catalog, 'JETCAT No. 03');
  assert.strictEqual(r.diameterCode, '04249');
  assert.strictEqual(r.diameterInches, '4.249"');
  assert.strictEqual(r.diameterMeaning, 'Maximum External OD');
  assert.strictEqual(r.crossSectionCode, '01');
  assert.strictEqual(r.crossSectionLabel, 'JE High Deflection');
  assert.strictEqual(r.materialThickness, '.010"');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.heatTreatCode, '01');
  assert.strictEqual(r.platingCode, 'SSA');
  assert.strictEqual((r.warnings || []).length, 0);
});

test('JVI 02316-030700-SSA — V-Seal catalog example', () => {
  const r = assertOk('JVI 02316-030700-SSA');
  assert.strictEqual(r.canonical, 'JVI 02316-030700-SSA');
  assert.strictEqual(r.geometryCode, 'VI');
  assert.strictEqual(r.family, 'V-Seal');
  assert.strictEqual(r.catalog, 'JETCAT No. 04');
  assert.strictEqual(r.diameterCode, '02316');
  assert.strictEqual(r.diameterInches, '2.316"');
  assert.strictEqual(r.diameterMeaning, 'Maximum External OD');
  assert.strictEqual(r.crossSectionCode, '03');
  assert.strictEqual(r.crossSectionNom, '3/32"');
  assert.strictEqual(r.materialCode, '07');
  assert.strictEqual(r.material, 'Hastelloy X');
  assert.strictEqual(r.heatTreatCode, '00');
  assert.strictEqual(r.heatTreat, 'None');
  assert.strictEqual(r.platingCode, 'SSA');
});

test('JME 04497-030106-SSB — Omega Seal catalog example', () => {
  const r = assertOk('JME 04497-030106-SSB');
  assert.strictEqual(r.canonical, 'JME 04497-030106-SSB');
  assert.strictEqual(r.geometryCode, 'ME');
  assert.strictEqual(r.family, 'Omega Seal');
  assert.strictEqual(r.catalog, 'JETCAT No. 05');
  assert.strictEqual(r.diameterCode, '04497');
  assert.strictEqual(r.diameterInches, '4.497"');
  assert.strictEqual(r.diameterMeaning, 'Minimum Internal ID');
  assert.strictEqual(r.crossSectionCode, '03');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.heatTreatCode, '06');
  assert.strictEqual(r.heatTreat, 'Precipitation Only');
  assert.strictEqual(r.platingCode, 'SSB');
  assert.strictEqual(r.platingThickness, '.0010–.0015"');
});

test('JEE 03000-020206 — unplated E-Seal (no plating segment)', () => {
  const r = assertOk('JEE 03000-020206');
  assert.strictEqual(r.canonical, 'JEE 03000-020206');
  assert.strictEqual(r.geometryCode, 'EE');
  assert.strictEqual(r.family, 'E-Seal');
  assert.strictEqual(r.diameterMeaning, 'Minimum Internal ID');
  assert.strictEqual(r.crossSectionCode, '02');
  assert.strictEqual(r.materialCode, '02');
  assert.strictEqual(r.material, 'Alloy X-750');
  assert.strictEqual(r.heatTreatCode, '06');
  assert.strictEqual(r.platingCode, null);
  assert.strictEqual(r.unplated, true);
  assert.ok(/unplated/i.test(r.plating));
});

test('JCA 01500-050304-AAA — coaxial C-Seal', () => {
  const r = assertOk('JCA 01500-050304-AAA');
  assert.strictEqual(r.canonical, 'JCA 01500-050304-AAA');
  assert.strictEqual(r.geometryCode, 'CA');
  assert.strictEqual(r.family, 'C-Seal');
  assert.ok(/Coaxial/i.test(r.geometry));
  assert.strictEqual(r.diameterMeaning, 'Minimum Internal ID');
  assert.strictEqual(r.diameterInches, '1.500"');
  assert.strictEqual(r.crossSectionCode, '05');
  assert.strictEqual(r.materialCode, '03');
  assert.strictEqual(r.material, 'Waspaloy');
  assert.strictEqual(r.heatTreatCode, '04');
  assert.strictEqual(r.platingCode, 'AAA');
  assert.strictEqual(r.plating, 'Gold');
});

test('JCI02707-030101-SSA — no-space formatting normalizes', () => {
  const r = assertOk('JCI02707-030101-SSA');
  assert.strictEqual(r.canonical, 'JCI 02707-030101-SSA');
  assert.strictEqual(r.geometryCode, 'CI');
  assert.strictEqual(r.diameterCode, '02707');
  assert.strictEqual(r.platingCode, 'SSA');
});

test('case-insensitive and spaced hyphens normalize', () => {
  const r = assertOk('jci 02707 - 030101 - ssa');
  assert.strictEqual(r.canonical, 'JCI 02707-030101-SSA');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.platingCode, 'SSA');
});

test('E-Seal series/cross-section mismatch warns (EI with CS 04)', () => {
  const r = assertOk('JEI 04249-040101-SSA');
  assert.ok(r.warnings && r.warnings.length > 0, 'expected mismatch warning');
  assert.ok(
    r.warnings.some((w) => /mismatch|EI|01, 02|04/i.test(w)),
    `unexpected warnings: ${r.warnings.join(' | ')}`
  );
  assert.strictEqual(r.crossSectionCode, '04');
  assert.strictEqual(r.ok, true);
});

test('E-Seal HI with CS 01 warns (wrong series band)', () => {
  const r = assertOk('JHI 04249-010101-SSA');
  assert.ok(r.warnings.some((w) => /mismatch|HI|03, 04, 05/i.test(w)));
});

test('invalid geometry code fails', () => {
  const r = assertFail('JXX 02707-030101-SSA');
  assert.ok(/geometry/i.test(r.error));
});

test('invalid C-Seal cross-section fails', () => {
  const r = assertFail('JCI 02707-990101-SSA');
  assert.ok(/cross-section/i.test(r.error));
});

test('invalid material code fails', () => {
  const r = assertFail('JCI 02707-030901-SSA');
  assert.ok(/material/i.test(r.error));
});

test('invalid heat treat code fails', () => {
  const r = assertFail('JCI 02707-030109-SSA');
  assert.ok(/heat/i.test(r.error));
});

test('invalid plating code fails', () => {
  const r = assertFail('JCI 02707-030101-ZZZ');
  assert.ok(/plating|coating/i.test(r.error));
});

test('malformed / empty input fails', () => {
  assertFail('');
  assertFail('02707-030101-SSA');
  assertFail('JCI02707');
  assertFail('Parker-ECI-003160');
});

test('E-Seal CS 04 thickness note documents catalog misprint correction', () => {
  const r = assertOk('JHI 01000-040101');
  assert.strictEqual(r.materialThickness, '.015"');
  assert.ok(r.materialThicknessNote && /misprint|p\.6|0\.015/i.test(r.materialThicknessNote));
});

test('generateSonkitPN does not invent mappings — RFQ context only', () => {
  const converted = generateSonkitPN('JCI 02707-030101-SSA');
  assert.strictEqual(converted.ok, false);
  assert.strictEqual(converted.custom, true);
  assert.strictEqual(converted.pending, true);
  assert.ok(!converted.pn, 'must not invent a Sonkit PN');
  assert.ok(converted.rfqContext && converted.rfqContext.includes('JCI 02707-030101-SSA'));
  assert.ok(converted.rfqContext.includes('Alloy 718'));
  assert.ok(/not yet confirmed|engineering quote/i.test(converted.message || SONKIT_PENDING_NOTE));
});

test('buildRfqContext includes diameter meaning and plating', () => {
  const r = assertOk('JME 04497-030106-SSB');
  const ctx = buildRfqContext(r);
  assert.ok(ctx.includes('Minimum Internal ID'));
  assert.ok(ctx.includes('4.497'));
  assert.ok(ctx.includes('SSB'));
});

test('catalog tables expose expected key counts', () => {
  assert.strictEqual(Object.keys(GEOMETRIES).length, 13);
  assert.strictEqual(Object.keys(C_CROSS_SECTIONS).length, 12);
  assert.strictEqual(Object.keys(E_CROSS_SECTIONS).length, 7);
  assert.strictEqual(Object.keys(V_CROSS_SECTIONS).length, 4);
  assert.strictEqual(Object.keys(OMEGA_CROSS_SECTIONS).length, 4);
  assert.strictEqual(Object.keys(MATERIALS).length, 8);
  assert.strictEqual(Object.keys(HEAT_TREATS).length, 7);
  assert.ok(Object.keys(PLATINGS).length >= 30);
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
